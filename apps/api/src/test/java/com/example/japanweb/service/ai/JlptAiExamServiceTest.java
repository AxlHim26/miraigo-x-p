package com.example.japanweb.service.ai;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

/** Real explanations the model has written, good and bad. */
class JlptAiExamServiceTest {
    @ParameterizedTest
    @ValueSource(strings = {
        "「簡単」có nghĩa dễ hiểu, phù hợp với câu \"vì dễ nên người mới có thể đọc\".",
        "Đoạn đầu nói \"市場へ行きました\" nên đáp án đúng là 市場.",
        "事故 đọc là じこ, nghĩa là \"tai nạn\"."})
    void acceptsVietnamese(String text) {
        assertThat(JlptAiExamService.explainsInVietnamese(text)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "",
        "「天気」の正しい読みは「てんき」です。",
        "「ので」表示原因，意為「因為下雨」所以不出門。",
        "文中提到 \"桃が目立ち\" nên đáp án là 桃.",
        "“急ぐ” có nghĩa là vội vàng; câu thứ hai dùng đúng nghĩa.",
        "Đáp án B đúng vì đây là cách đọc của từ."})
    void rejectsOtherLanguagesAndOptionPositions(String text) {
        assertThat(JlptAiExamService.explainsInVietnamese(text)).isFalse();
    }
}
