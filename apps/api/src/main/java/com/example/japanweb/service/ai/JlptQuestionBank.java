package com.example.japanweb.service.ai;

import com.example.japanweb.dto.request.jlpt.JlptParsedExamImportRequest.ParsedQuestion;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

/** Ready-made JLPT questions, kept per level and 問題. An item is one question, or one passage with its questions. */
@Component
@RequiredArgsConstructor
public class JlptQuestionBank {
    public record Stock(int total, int unused) {}

    private static final long DRAW_LOCK = 738_201L;
    private static final TypeReference<List<ParsedQuestion>> QUESTIONS = new TypeReference<>() {};

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    /** Adds the items the bank does not hold yet. */
    @Transactional
    public void add(String level, String section, int part, List<List<ParsedQuestion>> items, boolean used) {
        for (List<ParsedQuestion> item : items) {
            try {
                jdbc.update("INSERT INTO jlpt_question_bank (level, section, part, content_hash, questions, times_used) "
                        + "VALUES (?, ?, ?, ?, ?::jsonb, ?) ON CONFLICT DO NOTHING",
                    level, section, part, hash(item), mapper.writeValueAsString(item), used ? 1 : 0);
            } catch (JsonProcessingException error) {
                throw new IllegalStateException(error);
            }
        }
    }

    /** Takes up to {@code count} items, the least used first and otherwise at random, and counts them as used. */
    @Transactional(propagation = Propagation.MANDATORY)
    public List<List<ParsedQuestion>> draw(String level, String section, int part, int count) {
        // One draw at a time until the caller commits: two exams created together must not get the same questions.
        jdbc.execute("SELECT pg_advisory_xact_lock(" + DRAW_LOCK + ")");
        List<String> rows = jdbc.queryForList("UPDATE jlpt_question_bank SET times_used = times_used + 1 WHERE id IN ("
                + "SELECT id FROM jlpt_question_bank WHERE level = ? AND section = ? AND part = ? "
                + "ORDER BY times_used, random() LIMIT ?) RETURNING questions::text",
            String.class, level, section, part, count);
        return rows.stream().map(this::read).toList();
    }

    @Transactional(readOnly = true)
    public Stock stock(String level, String section, int part) {
        return jdbc.queryForObject("SELECT count(*), count(*) FILTER (WHERE times_used = 0) FROM jlpt_question_bank "
                + "WHERE level = ? AND section = ? AND part = ?",
            (row, index) -> new Stock(row.getInt(1), row.getInt(2)), level, section, part);
    }

    /** Prompts already in the bank, newest first, so the AI can be told not to repeat them. */
    @Transactional(readOnly = true)
    public List<String> recentPrompts(String level, String section, int part, int limit) {
        return jdbc.queryForList("SELECT questions->0->>'prompt' FROM jlpt_question_bank "
            + "WHERE level = ? AND section = ? AND part = ? ORDER BY id DESC LIMIT ?", String.class, level, section, part, limit);
    }

    /** The oldest questions are the hand-checked ones shipped with the app, so one of those shows the AI what is wanted. */
    @Transactional(readOnly = true)
    public Optional<List<ParsedQuestion>> example(String level, String section, int part) {
        return jdbc.queryForList("SELECT questions::text FROM (SELECT questions FROM jlpt_question_bank "
                + "WHERE level = ? AND section = ? AND part = ? ORDER BY id LIMIT 6) starter ORDER BY random() LIMIT 1",
            String.class, level, section, part).stream().findFirst().map(this::read);
    }

    private List<ParsedQuestion> read(String questions) {
        try {
            return mapper.readValue(questions, QUESTIONS);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException(error);
        }
    }

    private static String hash(List<ParsedQuestion> item) {
        StringBuilder text = new StringBuilder();
        for (ParsedQuestion question : item) text.append(question.getPassage()).append('\n').append(question.getPrompt()).append('\n');
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }
}
