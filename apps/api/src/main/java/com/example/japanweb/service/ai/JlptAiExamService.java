package com.example.japanweb.service.ai;

import com.example.japanweb.dto.request.jlpt.JlptCommunityExamImportRequest;
import com.example.japanweb.dto.request.jlpt.JlptParsedExamImportRequest.*;
import com.example.japanweb.entity.JlptExam;
import com.example.japanweb.entity.JlptReviewStatus;
import com.example.japanweb.exception.ApiException;
import com.example.japanweb.exception.ErrorCode;
import com.example.japanweb.repository.JlptExamRepository;
import com.example.japanweb.service.JlptImportService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Creates JLPT mock exams from a bank of questions written ahead of time, which takes well under a second.
 * Only when the bank lacks a 問題 (mondai) does Groq write it while the client polls the job. Learners see the
 * exam at once; lecturers can still reject it.
 */
@Slf4j
@Service
public class JlptAiExamService {
    public enum State { RUNNING, DONE, FAILED }

    public record Job(UUID id, long ownerId, String level, State state, int done, int total, String step,
                      Long examId, int questions, String error, Instant updatedAt) {}

    /** One 問題: what to write and how many questions; passages > 0 means reading text questions hang from. */
    private record Mondai(String section, int number, String name, String task, int questions, int passages) {
        /** 文章の文法: the passage carries blanks （１）（２）… that the questions ask about. */
        boolean numberedBlanks() {
            return section.equals("GRAMMAR_READING") && number == 3;
        }

        /** 文の組み立て: four fragments to put in order; the question asks which one lands on the ★. */
        boolean ordering() {
            return section.equals("GRAMMAR_READING") && number == 2;
        }

        /** Bank items one exam needs: passages, or single questions. */
        int items() {
            return passages > 0 ? passages : questions;
        }

        int questionsPerItem() {
            return passages > 0 ? questions / passages : 1;
        }
    }

    private static final Pattern JAPANESE = Pattern.compile("[\\p{IsHan}\\p{IsHiragana}\\p{IsKatakana}]");
    private static final String[] KEYS = {"A", "B", "C", "D"};
    private static final int PATIENT_RETRIES = 8;
    private static final java.security.SecureRandom RANDOM = new java.security.SecureRandom();

    private static final List<String> LEVELS = List.of("N5", "N4", "N3", "N2", "N1");
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter CREATED = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    /** Requests of the daily quota that topping up the bank leaves for people using the other AI features. */
    private static final int RESERVED_REQUESTS = 40;
    private static final int TOP_UPS_PER_ROUND = 3;

    private final GroqClient groq;
    private final JlptImportService importer;
    private final JlptQuestionBank bank;
    private final JlptExamRepository exams;
    private final TransactionTemplate transaction;
    private final ObjectMapper mapper;
    /**
     * Groq may grow the bank to this many exams' worth of questions per level. Off (0) by default: even after the
     * double-check some of its questions are wrong, and these exams reach learners without a review.
     */
    private final int maxSets;
    private final Map<UUID, Job> jobs = new ConcurrentHashMap<>();
    // One exam at a time: the token budget is shared, parallel exams would only queue on rate limits.
    private final ExecutorService worker = Executors.newSingleThreadExecutor(daemon("jlpt-ai-exam"));
    private final ScheduledExecutorService keeper = Executors.newSingleThreadScheduledExecutor(daemon("jlpt-question-bank"));

    public JlptAiExamService(GroqClient groq, JlptImportService importer, JlptQuestionBank bank, JlptExamRepository exams,
                             TransactionTemplate transaction, ObjectMapper mapper, @Value("${JLPT_BANK_MAX_SETS:0}") int maxSets) {
        this.groq = groq;
        this.importer = importer;
        this.bank = bank;
        this.exams = exams;
        this.transaction = transaction;
        this.mapper = mapper;
        this.maxSets = maxSets;
    }

    private static ThreadFactory daemon(String name) {
        return runnable -> {
            Thread thread = new Thread(runnable, name);
            thread.setDaemon(true);
            return thread;
        };
    }

    @EventListener(ApplicationReadyEvent.class)
    void prepareBank() {
        try {
            loadStarterQuestions();
        } catch (IOException | RuntimeException error) {
            log.error("Could not load the starter JLPT questions", error);
        }
        if (groq.configured() && maxSets > 0) keeper.scheduleWithFixedDelay(this::topUp, 5, 10, TimeUnit.MINUTES);
    }

    @PreDestroy
    void stop() {
        worker.shutdownNow();
        keeper.shutdownNow();
    }

    public Job start(long ownerId, String level) {
        prune();
        boolean busy = jobs.values().stream().anyMatch(job -> job.ownerId() == ownerId && job.state() == State.RUNNING);
        if (busy) throw new ApiException(ErrorCode.VALIDATION_FAILED, "Bạn đang có một đề được tạo. Đợi đề đó xong rồi tạo tiếp.");
        List<Mondai> plan = plan(level);
        UUID id = UUID.randomUUID();
        Saved saved = fromBank(level, plan);
        if (saved != null) {
            jobs.put(id, new Job(id, ownerId, level, State.DONE, plan.size(), plan.size(), "Đã tạo xong",
                saved.examId(), saved.questions(), null, Instant.now()));
            return jobs.get(id);
        }
        if (!groq.configured()) throw new ApiException(ErrorCode.SERVICE_UNAVAILABLE, "AI chưa được cấu hình (thiếu GROQ_API_KEY)");
        jobs.put(id, new Job(id, ownerId, level, State.RUNNING, 0, plan.size(), "Đang chờ", null, 0, null, Instant.now()));
        worker.submit(() -> run(id, level, plan));
        return jobs.get(id);
    }

    private record Saved(long examId, int questions) {}

    /** A whole exam from ready-made questions, or null (and nothing drawn) when a 問題 is missing from the bank. */
    private Saved fromBank(String level, List<Mondai> plan) {
        return transaction.execute(status -> {
            Map<Mondai, List<List<ParsedQuestion>>> drawn = new LinkedHashMap<>();
            for (Mondai mondai : plan) {
                List<List<ParsedQuestion>> items = bank.draw(level, mondai.section(), mondai.number(), mondai.items());
                if (items.size() < mondai.items()) {
                    status.setRollbackOnly();
                    return null;
                }
                drawn.put(mondai, items);
            }
            return save(level, drawn);
        });
    }

    /** Imports the exam and opens it to learners. Must run in a transaction. */
    private Saved save(String level, Map<Mondai, List<List<ParsedQuestion>>> parts) {
        Map<String, List<ParsedProblem>> sections = new LinkedHashMap<>();
        int written = 0;
        for (var part : parts.entrySet()) {
            List<ParsedQuestion> questions = part.getValue().stream().flatMap(List::stream).toList();
            if (questions.isEmpty()) continue;
            questions.forEach(JlptAiExamService::shuffleOptions);
            ParsedProblem problem = new ParsedProblem();
            problem.setProblemNumber(String.valueOf(part.getKey().number()));
            problem.setQuestions(questions);
            sections.computeIfAbsent(part.getKey().section(), key -> new ArrayList<>()).add(problem);
            written += questions.size();
        }
        if (written < 10 || !sections.containsKey("VOCABULARY") || !sections.containsKey("GRAMMAR_READING")
                || sections.get("GRAMMAR_READING").size() < 4) {
            throw GroqClient.badOutput();
        }
        JlptCommunityExamImportRequest request = new JlptCommunityExamImportRequest();
        request.setLevel(level);
        request.setTitle("Đề " + level + " do AI tạo");
        List<ParsedSection> parsed = new ArrayList<>();
        sections.forEach((type, problems) -> {
            ParsedSection section = new ParsedSection();
            section.setType(type);
            section.setProblems(number(problems));
            parsed.add(section);
        });
        request.setSections(parsed);
        JlptExam exam = exams.findById(importer.importCommunityExam(request).getExamId()).orElseThrow();
        // Exams can now be seconds apart, so the title carries a number as well as the time.
        exam.setTitle("Đề " + level + " số " + exam.getId() + " · AI tạo " + LocalDateTime.now(VIETNAM).format(CREATED));
        exam.setReviewStatus(JlptReviewStatus.APPROVED);
        exam.setReviewedBy("AI");
        exam.setReviewedAt(LocalDateTime.now());
        exams.save(exam);
        return new Saved(exam.getId(), written);
    }

    public Job get(long ownerId, UUID id) {
        Job job = jobs.get(id);
        if (job == null || job.ownerId() != ownerId) throw new ApiException(ErrorCode.RESOURCE_NOT_FOUND);
        return job;
    }

    private void run(UUID id, String level, List<Mondai> plan) {
        try {
            Map<Mondai, List<List<ParsedQuestion>>> parts = new LinkedHashMap<>();
            for (int index = 0; index < plan.size(); index++) {
                Mondai mondai = plan.get(index);
                update(id, index, "Đang soạn " + label(mondai.section()) + " · 問題" + mondai.number() + " (" + mondai.name() + ")");
                List<List<ParsedQuestion>> items = new ArrayList<>(transaction.execute(status ->
                    bank.draw(level, mondai.section(), mondai.number(), mondai.items())));
                int missing = mondai.items() - items.size();
                if (missing > 0) {
                    List<List<ParsedQuestion>> written = write(level, mondai, missing, PATIENT_RETRIES);
                    bank.add(level, mondai.section(), mondai.number(), written, true);
                    items.addAll(written);
                }
                parts.put(mondai, items);
            }
            update(id, plan.size(), "Đang lưu đề");
            Saved saved = transaction.execute(status -> save(level, parts));
            jobs.computeIfPresent(id, (key, job) -> new Job(id, job.ownerId(), level, State.DONE, job.total(), job.total(),
                "Đã tạo xong", saved.examId(), saved.questions(), null, Instant.now()));
        } catch (Exception error) {
            log.warn("AI exam {} failed: {}", id, error.getMessage());
            String message = error instanceof ApiException api ? api.getMessage() : "Không tạo được đề lúc này. Thử lại sau.";
            jobs.computeIfPresent(id, (key, job) -> new Job(id, job.ownerId(), level, State.FAILED, job.done(), job.total(),
                "Thất bại", null, 0, message, Instant.now()));
        }
    }

    // ── the bank ─────────────────────────────────────────────────────────────

    /** Questions shipped with the app, so that every level works from the first start, with or without an AI key. */
    private void loadStarterQuestions() throws IOException {
        try (InputStream file = new ClassPathResource("data/jlpt-question-bank.json").getInputStream()) {
            for (JsonNode part : mapper.readTree(file)) {
                String level = part.path("level").asText();
                plan(level).stream()
                    .filter(mondai -> mondai.section().equals(part.path("section").asText()) && mondai.number() == part.path("part").asInt())
                    .findFirst()
                    .ifPresent(mondai -> bank.add(level, mondai.section(), mondai.number(), parse(part, mondai, false), false));
            }
        }
    }

    /** Keeps one unused exam's worth of questions per level, a few requests at a time. */
    private void topUp() {
        try {
            int written = 0;
            for (String level : LEVELS) {
                for (Mondai mondai : plan(level)) {
                    JlptQuestionBank.Stock stock = bank.stock(level, mondai.section(), mondai.number());
                    if (stock.unused() >= mondai.items() || stock.total() >= maxSets * mondai.items()) continue;
                    boolean busy = jobs.values().stream().anyMatch(job -> job.state() == State.RUNNING);
                    if (busy || written == TOP_UPS_PER_ROUND || groq.remainingRequests() <= RESERVED_REQUESTS + 1) return;
                    List<List<ParsedQuestion>> items = write(level, mondai, mondai.items(), 0);
                    bank.add(level, mondai.section(), mondai.number(), items, false);
                    written++;
                }
            }
        } catch (RuntimeException error) {
            log.warn("Could not top up the JLPT question bank: {}", error.getMessage());
        }
    }

    // ── one 問題 ─────────────────────────────────────────────────────────────

    /** Asks Groq for {@code count} items; may return fewer. {@code retries} > 0 means somebody is waiting for the result. */
    private List<List<ParsedQuestion>> write(String level, Mondai mondai, int count, int retries) {
        String question = mondai.ordering()
            ? "{\"before\":\"phần đầu câu\",\"parts\":[\"mảnh 1\",\"mảnh 2\",\"mảnh 3\",\"mảnh 4\"],\"after\":\"phần cuối câu\",\"explanation\":\"...\"}"
            : "{\"prompt\":\"...\",\"options\":[\"...\",\"...\",\"...\",\"...\"],\"answer\":0,\"explanation\":\"...\"}";
        String shape = "{\"items\":[{\"passage\":" + (mondai.passages() > 0 ? "\"đoạn văn tiếng Nhật\"" : "null")
            + ",\"questions\":[" + question + "]}]}";
        String amount = mondai.passages() > 0
            ? "Viết đúng " + count + " đoạn văn, mỗi đoạn đúng " + mondai.questionsPerItem() + " câu hỏi."
            : "Viết đúng " + count + " câu hỏi trong một item duy nhất (passage là null).";
        List<String> known = mondai.passages() > 0 ? List.of() : bank.recentPrompts(level, mondai.section(), mondai.number(), 15);
        String example = bank.example(level, mondai.section(), mondai.number()).map(JlptAiExamService::describe).orElse("");
        String prompt = String.join("\n",
            "Soạn 問題" + mondai.number() + " (" + mondai.name() + ") cho đề thi thử JLPT " + level + ".",
            mondai.task(),
            amount,
            "- Từ vựng, ngữ pháp và độ dài câu đúng trình độ " + level + ", giống đề JLPT thật.",
            mondai.ordering()
                ? "- parts là 4 mảnh khác nhau, viết theo đúng thứ tự trong câu; mỗi mảnh là một từ hoặc cụm từ trọn vẹn, không tách đuôi động từ như 「ます」「て」「います」 thành mảnh riêng; ghép before + parts + after phải thành câu tự nhiên và chỉ có một cách xếp đúng."
                : "- Mỗi câu có đúng 4 lựa chọn khác nhau bằng tiếng Nhật; thay từng lựa chọn vào câu để chắc chắn chỉ một cái đúng, ba cái kia sai rõ ràng. answer là chỉ số 0..3 của đáp án đúng.",
            "- explanation: 1–2 câu bằng TIẾNG VIỆT, tuyệt đối không giải thích bằng tiếng Nhật, tiếng Trung hay tiếng Anh. Đặt từ tiếng Nhật được trích trong 「」.",
            "- Trong explanation không nhắc tới thứ tự hay chữ cái của lựa chọn, vì các lựa chọn sẽ được xáo trộn.",
            mondai.section().equals("VOCABULARY") ? "- Đây là phần từ vựng: lựa chọn phải là từ có nghĩa, không hỏi trợ từ hay đuôi chia động từ." : "",
            example.isEmpty() ? "" : "- Viết đúng dạng và độ khó như câu mẫu này, nhưng nội dung khác: " + example,
            known.isEmpty() ? "" : "- Không lặp lại từ hoặc câu đã có: " + String.join(" / ", known),
            "Trả về đúng một JSON object theo mẫu:",
            shape);
        List<List<ParsedQuestion>> items = new ArrayList<>();
        int attempts = retries > 0 ? 3 : 1;
        for (int attempt = 0; attempt < attempts && items.size() < count; attempt++) {
            JsonNode raw;
            try {
                raw = groq.json("Bạn là chuyên gia ra đề thi JLPT cho người Việt. Chỉ trả về JSON hợp lệ.", prompt,
                    attempt == 0 ? 0.7 : 0.4, budget(mondai), retries);
            } catch (ApiException error) {
                log.info("AI exam: 問題{} ({}) attempt {} failed: {}", mondai.number(), mondai.section(), attempt + 1, error.getMessage());
                continue;
            }
            for (List<ParsedQuestion> item : confirmed(level, parse(raw, mondai, true), retries)) {
                String text = item.get(0).getPrompt();
                boolean repeated = mondai.passages() == 0 && items.stream().anyMatch(other -> other.get(0).getPrompt().equals(text));
                if (items.size() < count && !repeated) items.add(item);
            }
        }
        if (items.size() < count) {
            log.warn("AI exam: 問題{} ({}) got {} of {} items", mondai.number(), mondai.section(), items.size(), count);
        }
        return items;
    }

    /** A second look at what the model wrote: it solves the questions without the key, and only undisputed ones stay. */
    private List<List<ParsedQuestion>> confirmed(String level, List<List<ParsedQuestion>> items, int retries) {
        if (items.isEmpty()) return items;
        StringBuilder paper = new StringBuilder();
        int number = 0;
        for (List<ParsedQuestion> item : items) {
            if (item.get(0).getPassage() != null) paper.append("[Đoạn văn] ").append(item.get(0).getPassage()).append('\n');
            for (ParsedQuestion question : item) {
                shuffleOptions(question);
                paper.append("Câu ").append(++number).append(": ").append(describe(List.of(question))).append('\n');
            }
        }
        JsonNode answers;
        try {
            answers = groq.json("Bạn là giám khảo tiếng Nhật rất khắt khe. Chỉ trả về JSON hợp lệ.", String.join("\n",
                "Giải " + number + " câu JLPT " + level + " dưới đây. Với mỗi câu, thử từng lựa chọn và liệt kê MỌI lựa chọn mà người Nhật có thể chấp nhận là đúng.",
                "Nếu hai lựa chọn đều chấp nhận được thì ghi cả hai; nếu không cái nào đúng hoặc câu bị lỗi thì để mảng rỗng.",
                "Trả về {\"answers\":[[\"A\"],[\"B\",\"D\"],...]} đúng " + number + " phần tử, theo thứ tự câu.",
                paper), 0.1, Math.min(5000, 1500 + number * 300), retries).path("answers");
        } catch (ApiException error) {
            log.info("AI exam: could not double-check {} questions: {}", number, error.getMessage());
            // Somebody is waiting for this exam; the bank can wait for a better day.
            return retries > 0 ? items : List.of();
        }
        List<List<ParsedQuestion>> kept = new ArrayList<>();
        int index = 0;
        for (List<ParsedQuestion> item : items) {
            boolean agreed = true;
            for (ParsedQuestion question : item) {
                JsonNode answer = answers.path(index++);
                agreed &= answer.size() == 1 && answer.get(0).asText().equals(question.getCorrectAnswer());
            }
            if (agreed) kept.add(item);
        }
        log.info("AI exam: kept {} of {} items after the double-check", kept.size(), items.size());
        return kept;
    }

    /** One line per question: the prompt and its options, without the key. */
    private static String describe(List<ParsedQuestion> item) {
        return item.stream().map(question -> question.getPrompt() + " [" + question.getOptions().stream()
            .map(option -> option.getKey() + ". " + option.getText()).collect(Collectors.joining(" / ")) + "]").collect(Collectors.joining("; "));
    }

    private static int budget(Mondai mondai) {
        return Math.min(6000, 1800 + mondai.questions() * 350 + mondai.passages() * 600);
    }

    /** Valid items only: with a passage they hold all its questions, otherwise one question each. */
    private static List<List<ParsedQuestion>> parse(JsonNode raw, Mondai mondai, boolean checkWriting) {
        List<List<ParsedQuestion>> result = new ArrayList<>();
        for (JsonNode item : raw.path("items")) {
            String passage = PracticeAiService.text(item, "passage");
            if (mondai.passages() > 0 && !JAPANESE.matcher(passage).find()) continue;
            if (mondai.numberedBlanks() && !hasNumberedBlanks(passage, mondai.questions())) continue;
            List<ParsedQuestion> questions = new ArrayList<>();
            for (JsonNode node : item.path("questions")) {
                ParsedQuestion question = mondai.ordering() ? ordering(node) : choice(node);
                if (question == null) continue;
                question.setPassage(mondai.passages() > 0 ? passage : null);
                if (checkWriting && (!explainsInVietnamese(question.getExplanation()) || poorChoices(question, mondai))) continue;
                questions.add(question);
            }
            if (mondai.passages() == 0) {
                questions.forEach(question -> result.add(List.of(question)));
            } else if (questions.size() >= mondai.questionsPerItem()
                    && (!mondai.numberedBlanks() || questions.size() == mondai.questionsPerItem())) {
                result.add(new ArrayList<>(questions.subList(0, mondai.questionsPerItem())));
            }
        }
        return result;
    }

    private static ParsedQuestion choice(JsonNode node) {
        String prompt = PracticeAiService.text(node, "prompt");
        List<String> options = fourDistinct(node.path("options"));
        int answer = node.path("answer").asInt(-1);
        if (prompt.isEmpty() || options == null || answer < 0 || answer > 3) return null;
        return question(prompt, options, options.get(answer), PracticeAiService.text(node, "explanation"));
    }

    /** Builds the ★ question from fragments given in the right order, so the answer key cannot be wrong. */
    private static ParsedQuestion ordering(JsonNode node) {
        List<String> parts = fourDistinct(node.path("parts"));
        String before = PracticeAiService.text(node, "before");
        String after = PracticeAiService.text(node, "after");
        if (parts == null || (before + after).isEmpty()) return null;
        // Taken from the text rather than at random: the same question must always look the same to the bank.
        int star = 1 + Math.floorMod(String.join("", parts).hashCode(), 3);
        StringBuilder prompt = new StringBuilder(before);
        for (int index = 0; index < 4; index++) prompt.append(index == star ? " ＿★＿" : " ＿＿＿");
        String explanation = "Câu đúng: 「" + before + String.join("", parts) + after + "」. " + PracticeAiService.text(node, "explanation");
        return question(prompt.append(' ').append(after).toString().strip(), parts, parts.get(star), explanation.strip());
    }

    private static List<String> fourDistinct(JsonNode values) {
        Set<String> distinct = new LinkedHashSet<>();
        for (JsonNode value : values) distinct.add(value.asText("").strip());
        return values.size() == 4 && distinct.size() == 4 && !distinct.contains("") ? new ArrayList<>(distinct) : null;
    }

    private static ParsedQuestion question(String prompt, List<String> options, String right, String explanation) {
        ParsedQuestion question = new ParsedQuestion();
        question.setPrompt(prompt);
        question.setExplanation(explanation);
        setOptions(question, options, right);
        return question;
    }

    private static void setOptions(ParsedQuestion question, List<String> texts, String right) {
        List<ParsedOption> options = new ArrayList<>();
        for (int index = 0; index < texts.size(); index++) {
            ParsedOption option = new ParsedOption();
            option.setKey(KEYS[index]);
            option.setText(texts.get(index));
            options.add(option);
        }
        question.setOptions(options);
        question.setCorrectAnswer(KEYS[texts.indexOf(right)]);
    }

    /** Models put the right answer first far too often, and a question can return in a later exam: mix the options each time. */
    private static void shuffleOptions(ParsedQuestion question) {
        String right = question.getOptions().stream().filter(option -> option.getKey().equals(question.getCorrectAnswer()))
            .findFirst().orElseThrow().getText();
        List<String> texts = question.getOptions().stream().map(ParsedOption::getText).collect(Collectors.toCollection(ArrayList::new));
        Collections.shuffle(texts, RANDOM);
        setOptions(question, texts, right);
    }

    /** Fragments that only finish the verb before them, which give the order away. */
    private static final Pattern VERB_ENDING = Pattern.compile("(て|で|い|し)?(います|いる|いた|ます|ました|ません|ましょう)|て|た|です|でした");
    private static final Pattern PARTICLE = Pattern.compile("[はがをにでとへもの]|から|まで|より");
    private static final Pattern QUOTED = Pattern.compile("[「『“\"'(（【][^」』”\"')）】]*[」』”\"')）】]");
    private static final Pattern VIETNAMESE = Pattern.compile("[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]");
    /** Outside quotes: a Japanese clause, or characters that only Chinese uses. */
    private static final Pattern FOREIGN_CLAUSE = Pattern.compile("[\\p{IsHan}\\p{IsHiragana}\\p{IsKatakana}ー、。]{10,}|[說说這这們们麼么來请請對为為應应]|\\p{IsHan}{4,}");
    /** "đáp án B", "câu thứ hai": wrong once the options are shuffled. */
    private static final Pattern OPTION_POSITION = Pattern.compile(
        "(đáp án|lựa chọn|phương án|câu)\\s+([A-D1-4]\\b|thứ\\s|đầu tiên)", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    static boolean explainsInVietnamese(String explanation) {
        String text = QUOTED.matcher(java.text.Normalizer.normalize(explanation, java.text.Normalizer.Form.NFC)).replaceAll(" ");
        return VIETNAMESE.matcher(text.toLowerCase(Locale.ROOT)).find() && !FOREIGN_CLAUSE.matcher(text).find()
            && !OPTION_POSITION.matcher(text).find();
    }

    /** Known bad choices: particles in the vocabulary part, bare verb endings to put in order, or pairs that nearly always both fit the same blank. */
    private static boolean poorChoices(ParsedQuestion question, Mondai mondai) {
        if (mondai.section().equals("VOCABULARY")) {
            return question.getOptions().stream().filter(option -> PARTICLE.matcher(option.getText()).matches()).count() > 1;
        }
        if (mondai.ordering()) {
            return question.getOptions().stream().anyMatch(option -> VERB_ENDING.matcher(option.getText()).matches());
        }
        if (mondai.number() != 1) return false;
        Set<String> texts = question.getOptions().stream().map(ParsedOption::getText).collect(Collectors.toSet());
        return texts.containsAll(Set.of("から", "ので")) || texts.containsAll(Set.of("が", "けど")) || texts.containsAll(Set.of("けれど", "けど"));
    }

    private static boolean hasNumberedBlanks(String passage, int count) {
        String text = java.text.Normalizer.normalize(passage, java.text.Normalizer.Form.NFKC);
        for (int blank = 1; blank <= count; blank++) if (!text.contains("(" + blank + ")")) return false;
        return true;
    }

    /** Questions are numbered 1..n through each section, as on the real paper. */
    private static List<ParsedProblem> number(List<ParsedProblem> problems) {
        int next = 1;
        for (ParsedProblem problem : problems) {
            for (ParsedQuestion question : problem.getQuestions()) question.setNumber(String.valueOf(next++));
        }
        return problems;
    }

    // ── exam plan ────────────────────────────────────────────────────────────

    /** A shortened paper: every 問題 type of the level, with fewer questions than the real exam. */
    private static List<Mondai> plan(String level) {
        boolean basic = level.equals("N5") || level.equals("N4");
        List<Mondai> plan = new ArrayList<>(List.of(
            new Mondai("VOCABULARY", 1, "漢字読み", "Mỗi câu là một câu tiếng Nhật có một từ kanji được đặt trong 【 】; 4 lựa chọn là các cách đọc bằng hiragana, chỉ một cách đúng.", 5, 0),
            new Mondai("VOCABULARY", 2, "表記", "Mỗi câu là một câu tiếng Nhật có một từ viết bằng hiragana đặt trong 【 】; 4 lựa chọn là các cách viết bằng kanji (dễ nhầm lẫn), chỉ một cách đúng.", 4, 0),
            new Mondai("VOCABULARY", 3, "文脈規定", "Mỗi câu là một câu tiếng Nhật có một chỗ trống （　　）; 4 lựa chọn là các từ vựng, chỉ một từ hợp ngữ cảnh.", 5, 0),
            new Mondai("VOCABULARY", 4, "言い換え類義", "Mỗi câu là một câu tiếng Nhật có một từ/cụm từ gạch chân đặt trong 【 】; 4 lựa chọn là các câu hoặc cụm từ, chỉ một cái có nghĩa gần nhất.", 3, 0)));
        if (!level.equals("N5")) {
            plan.add(new Mondai("VOCABULARY", 5, "用法", "prompt là một từ vựng tiếng Nhật; 4 lựa chọn là 4 câu tiếng Nhật dùng từ đó, chỉ một câu dùng đúng nghĩa và đúng cách.", 3, 0));
        }
        plan.addAll(List.of(
            new Mondai("GRAMMAR_READING", 1, "文法形式の判断", "Mỗi câu là một câu tiếng Nhật có một chỗ trống （　　）; 4 lựa chọn là mẫu ngữ pháp/trợ từ, chỉ một cái đúng.", basic ? 6 : 7, 0),
            new Mondai("GRAMMAR_READING", 2, "文の組み立て", "Mỗi câu là một câu tiếng Nhật hoàn chỉnh được tách thành phần đầu (before), bốn mảnh cần sắp xếp (parts) và phần cuối (after).", 3, 0),
            new Mondai("GRAMMAR_READING", 3, "文章の文法", "Viết một đoạn văn tiếng Nhật khoảng 5–7 câu. Trong đoạn văn đặt đúng 3 chỗ trống, viết nguyên văn là （１）、（２）、（３） ngay tại vị trí bị bỏ trống (không dùng （　）). Câu hỏi thứ n hỏi chỗ trống （n）, prompt là 「（n）に入るものはどれですか。」, 4 lựa chọn là từ/mẫu ngữ pháp điền vào chỗ đó.", 3, 1),
            new Mondai("GRAMMAR_READING", 4, "内容理解（短文）", "Mỗi đoạn văn là một văn bản ngắn (thư, thông báo, ghi chú…) khoảng " + (basic ? "80–120" : "150–200") + " chữ; câu hỏi hỏi nội dung chính hoặc ý của người viết.", 2, 2),
            new Mondai("GRAMMAR_READING", 5, "内容理解（中文）", "Đoạn văn là một bài viết khoảng " + (basic ? "250–350" : "400–500") + " chữ; các câu hỏi hỏi chi tiết, lý do và ý chính.", 3, 1)));
        return plan;
    }

    private static String label(String section) {
        return section.equals("VOCABULARY") ? "Từ vựng" : "Ngữ pháp・Đọc hiểu";
    }

    private void update(UUID id, int done, String step) {
        jobs.computeIfPresent(id, (key, job) -> new Job(id, job.ownerId(), job.level(), State.RUNNING, done, job.total(),
            step, null, 0, null, Instant.now()));
    }

    private void prune() {
        Instant cutoff = Instant.now().minusSeconds(3600);
        jobs.values().removeIf(job -> job.state() != State.RUNNING && job.updatedAt().isBefore(cutoff));
    }
}
