-- Questions written ahead of time. A mock exam is assembled from these, so creating one does not wait for the AI.
-- One row is one question, or one passage with all of its questions.
CREATE TABLE IF NOT EXISTS jlpt_question_bank (
    id           BIGSERIAL PRIMARY KEY,
    level        VARCHAR(10)  NOT NULL,
    section      VARCHAR(30)  NOT NULL,
    part         INTEGER      NOT NULL,
    content_hash VARCHAR(64)  NOT NULL,
    questions    JSONB        NOT NULL,
    times_used   INTEGER      NOT NULL DEFAULT 0,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (level, section, part, content_hash)
);
CREATE INDEX IF NOT EXISTS idx_jlpt_question_bank_usage ON jlpt_question_bank (level, section, part, times_used);
