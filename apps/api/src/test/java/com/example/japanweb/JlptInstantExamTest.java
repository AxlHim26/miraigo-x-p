package com.example.japanweb;

import com.example.japanweb.dto.request.jlpt.JlptParsedExamImportRequest.ParsedQuestion;
import com.example.japanweb.entity.User;
import com.example.japanweb.repository.UserRepository;
import com.example.japanweb.service.ai.JlptQuestionBank;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Without an AI key: exams must come from the question bank alone. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = {"GROQ_API_KEY=", "JLPT_BANK_MAX_SETS=0"})
@AutoConfigureMockMvc
class JlptInstantExamTest {
    private static final String PASSWORD = "correct-horse-1";

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder encoder;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JlptQuestionBank bank;
    private final Map<String, String> tokens = new HashMap<>();
    private User learner;
    private User lecturer;

    @BeforeEach
    void setUp() {
        learner = user("instant-learner", User.Role.USER);
        lecturer = user("instant-lecturer", User.Role.LECTURER);
    }

    @ParameterizedTest
    @ValueSource(strings = {"N5", "N4", "N3", "N2", "N1"})
    void anExamIsReadyInTheFirstAnswerAndOpenToLearners(String level) throws Exception {
        JsonNode job = create(level);
        assertThat(job.path("state").asText()).isEqualTo("DONE");
        assertThat(job.path("questions").asInt()).isEqualTo(level.equals("N5") ? 34 : level.equals("N4") ? 37 : 38);
        // The apps poll the job after starting it.
        JsonNode polled = data(as(lecturer, get("/api/v1/jlpt/community-exams/generate/{id}", job.path("id").asText())));
        assertThat(polled.path("state").asText()).isEqualTo("DONE");

        JsonNode listed = data(as(learner, get("/api/v1/jlpt/exams")));
        assertThat(listed.findValuesAsText("id")).contains(job.path("examId").asText());

        // Every question keeps exactly one key, whatever order its options were shuffled into.
        assertThat(jdbc.queryForObject("""
            SELECT count(*) FROM jlpt_questions q JOIN jlpt_sections s ON s.id = q.section_id
            JOIN jlpt_answer_keys k ON k.question_id = q.id
            JOIN jlpt_question_options o ON o.question_id = q.id AND o.option_key = k.correct_option_key
            WHERE s.exam_id = ?""", Integer.class, job.path("examId").asLong())).isEqualTo(job.path("questions").asInt());
    }

    @Test
    void theNextExamAsksOtherQuestionsAndIsListedFirst() throws Exception {
        jdbc.update("UPDATE jlpt_question_bank SET times_used = 0");
        long first = create("N4").path("examId").asLong();
        long second = create("N4").path("examId").asLong();
        Set<String> shared = new HashSet<>(questions(first));
        shared.retainAll(questions(second));
        assertThat(shared).isEmpty();

        List<Long> n4 = new ArrayList<>();
        data(as(learner, get("/api/v1/jlpt/exams"))).forEach(exam -> {
            if (exam.path("level").asText().equals("N4")) n4.add(exam.path("id").asLong());
        });
        assertThat(n4.indexOf(second)).isLessThan(n4.indexOf(first));
    }

    @Test
    void aLearnerCanSitTheExamAgain() throws Exception {
        long exam = create("N5").path("examId").asLong();
        long first = attempt(exam);
        long question = jdbc.queryForObject("SELECT min(q.id) FROM jlpt_questions q JOIN jlpt_sections s ON s.id = q.section_id WHERE s.exam_id = ?",
            Long.class, exam);
        mvc.perform(as(learner, patch("/api/v1/jlpt/attempts/{id}/answers", first)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"answers\":[{\"questionId\":" + question + ",\"selectedOptionKey\":\"A\"}]}")).andExpect(status().isOk());
        mvc.perform(as(learner, post("/api/v1/jlpt/attempts/{id}/submit", first))).andExpect(status().isOk());

        long second = attempt(exam);
        assertThat(second).isNotEqualTo(first);
        mvc.perform(as(learner, post("/api/v1/jlpt/attempts/{id}/submit", second))).andExpect(status().isOk());
        assertThat(data(as(learner, get("/api/v1/jlpt/attempts/{id}/result", first))).path("examId").asLong()).isEqualTo(exam);
    }

    /** The same checks that filter the AI's writing must not drop a shipped question unnoticed. */
    @Test
    void everyStarterQuestionIsInTheBank() throws Exception {
        for (JsonNode part : mapper.readTree(new ClassPathResource("data/jlpt-question-bank.json").getInputStream())) {
            assertThat(bank.stock(part.path("level").asText(), part.path("section").asText(), part.path("part").asInt()).total())
                .as("%s %s %s", part.path("level"), part.path("section"), part.path("part")).isEqualTo(part.path("items").size());
        }
    }

    @Test
    void addingTheSameQuestionTwiceKeepsOne() {
        ParsedQuestion question = new ParsedQuestion();
        question.setPrompt("同じ質問");
        bank.add("N9", "VOCABULARY", 1, List.of(List.of(question)), false);
        bank.add("N9", "VOCABULARY", 1, List.of(List.of(question)), false);
        assertThat(bank.stock("N9", "VOCABULARY", 1)).isEqualTo(new JlptQuestionBank.Stock(1, 1));
    }

    private JsonNode create(String level) throws Exception {
        return data(as(lecturer, post("/api/v1/jlpt/community-exams/generate")).contentType(MediaType.APPLICATION_JSON)
            .content("{\"level\":\"" + level + "\"}"));
    }

    private long attempt(long exam) throws Exception {
        return data(as(learner, post("/api/v1/jlpt/exams/{id}/attempts", exam))).path("attemptId").asLong();
    }

    private List<String> questions(long exam) {
        return jdbc.queryForList("SELECT concat(q.passage_text, q.prompt) FROM jlpt_questions q JOIN jlpt_sections s ON s.id = q.section_id WHERE s.exam_id = ?",
            String.class, exam);
    }

    private JsonNode data(MockHttpServletRequestBuilder request) throws Exception {
        String body = mvc.perform(request).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        return mapper.readTree(body).path("data");
    }

    private User user(String name, User.Role role) {
        return users.findByUsername(name).orElseGet(() -> users.save(User.builder()
            .username(name).email(name + "@example.com").passwordHash(encoder.encode(PASSWORD)).role(role).build()));
    }

    private MockHttpServletRequestBuilder as(User user, MockHttpServletRequestBuilder request) throws Exception {
        String token = tokens.get(user.getUsername());
        if (token == null) {
            String body = mapper.writeValueAsString(Map.of("username", user.getUsername(), "password", PASSWORD));
            token = data(post("/api/v1/auth/authenticate").contentType(MediaType.APPLICATION_JSON).content(body)).path("token").asText();
            tokens.put(user.getUsername(), token);
        }
        return request.header("Authorization", "Bearer " + token);
    }
}
