import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { getMediaUrl, VOICE_CREDIT } from '@/components/ui/learner-detail';
import { JlptAudio } from '@/features/practice/components/jlpt-audio';
import { OptionRow, PassageBlock, QuestionStem } from '@/features/practice/components/jlpt-exam-parts';
import { JlptButton, JlptScreen, JlptScroll, ListCard, LoadState, PageTitle, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { RubyText } from '@/features/practice/components/ruby-text';
import { evaluatePlacement, getJlptQuestions, getPublishedExams } from '@/features/practice/services/jlpt-service';
import { useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import type { JlptPracticeQuestion } from '@/features/practice/types/jlpt-schema';

export const jlptLevels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
const topics = [
  { id: 'LANGUAGE_KNOWLEDGE', label: 'Từ vựng và Kanji', ja: '言語知識', note: 'Cách đọc, cách viết, từ vựng' },
  { id: 'GRAMMAR_KNOWLEDGE', label: 'Ngữ pháp', ja: '文法', note: 'Mẫu câu và cấu trúc' },
  { id: 'READING', label: 'Đọc hiểu', ja: '読解', note: 'Đoạn văn và câu hỏi' },
  { id: 'LISTENING', label: 'Nghe hiểu', ja: '聴解', note: 'Nghe và chọn đáp án' },
] as const;

function parseLevel(value: string) {
  return jlptLevels.find((level) => level.toLowerCase() === value.toLowerCase());
}

function levelHref(level: string) {
  return { pathname: '/practice/jlpt/[level]' as const, params: { level: level.toLowerCase() } };
}

/** A level: each skill to practise as a ruled line, then the timed mock exams. */
export function JlptLevelScreen() {
  const params = useLocalSearchParams<{ level: string }>();
  const level = parseLevel(params.level);
  return (
    <JlptScreen>
      <ScreenBar onBack={() => router.replace(Platform.OS === 'web' ? '/practice/jlpt' : '/practice')}
        backLabel={Platform.OS === 'web' ? 'Luyện thi JLPT' : 'Luyện tập'} />
      <JlptScroll>
        {level ? (
          <>
            <PageTitle kicker="LUYỆN THI NĂNG LỰC NHẬT NGỮ" title={`JLPT ${level}`} note="Luyện từng kỹ năng, hoặc làm đề thi thử có tính giờ." />
            {topics.map((topic) => (
              <ListCard key={topic.id} title={`${topic.label} (${topic.ja})`} meta={topic.note}
                right={<Txt size={18} color="soft">→</Txt>}
                onPress={() => router.push({ pathname: '/practice/jlpt/[level]/quiz', params: { level: params.level, type: topic.id } })} />
            ))}
            <ListCard title="Đề thi thử (模擬試験)" meta="Có đồng hồ, chấm điểm theo thang JLPT" right={<Txt size={18} color="accent" weight="700">→</Txt>}
              onPress={() => router.push({ pathname: '/practice/jlpt/[level]/mock', params: { level: params.level } })} />
          </>
        ) : <Txt>Cấp độ JLPT không hợp lệ.</Txt>}
      </JlptScroll>
    </JlptScreen>
  );
}

export function JlptMockScreen() {
  const params = useLocalSearchParams<{ level: string }>();
  const level = parseLevel(params.level);
  const exams = useQuery({ queryKey: ['jlpt', 'published-exams'], queryFn: getPublishedExams, enabled: !!level });
  const available = exams.data?.filter((exam) => exam.level.toUpperCase() === level);
  return (
    <JlptScreen>
      <ScreenBar onBack={() => router.replace(level ? levelHref(level) : '/practice')} backLabel={level ?? 'Luyện tập'} />
      <JlptScroll>
        <PageTitle kicker={`ĐỀ THI THỬ · ${level ?? 'JLPT'}`} title={level ? `Thi thử JLPT ${level}` : 'Thi thử JLPT'} />
        <LoadState pending={!!level && exams.isPending} error={exams.error} missing={!level} retry={() => void exams.refetch()} />
        {available?.length === 0 && <Txt color="soft">Chưa có đề thi được công bố cho cấp độ này.</Txt>}
        {available?.map((exam, index) => (
          <ListCard key={exam.id} index={String(index + 1)} title={exam.title} meta={`${exam.totalDurationMinutes} phút`}
            right={<Txt size={13} weight="700" color="accent">Mở đề →</Txt>}
            onPress={() => router.push({ pathname: '/practice/jlpt/exam/[examId]', params: { examId: exam.id } })} />
        ))}
      </JlptScroll>
    </JlptScreen>
  );
}

export function JlptQuizScreen() {
  const params = useLocalSearchParams<{ level: string; type?: string }>();
  const placement = params.level.toLowerCase() === 'placement';
  const level = placement ? 'PLACEMENT' : parseLevel(params.level);
  const topic = topics.find((item) => item.id === params.type);
  const type = placement ? 'ASSESSMENT' : topic?.id;
  const valid = !!level && !!type;
  const query = useQuery({
    queryKey: ['jlpt', 'practice', level, type],
    queryFn: ({ signal }) => getJlptQuestions(level!, type!, signal),
    enabled: valid,
    staleTime: Infinity,
    refetchOnMount: false,
  });
  return (
    <JlptScreen>
      <ScreenBar onBack={() => router.replace(level && !placement ? levelHref(level) : '/practice')} backLabel={placement ? 'Luyện tập' : (level ?? 'Luyện tập')} />
      <JlptScroll>
        <PageTitle kicker={placement ? 'XẾP LỚP' : `${level ?? 'JLPT'} · LUYỆN TẬP`} title={placement ? 'Kiểm tra xếp lớp' : (topic?.label ?? 'Luyện tập')} />
        <LoadState pending={valid && query.isFetching} error={query.error} missing={!valid} retry={() => void query.refetch()} />
        {query.data?.length === 0 && <Txt color="soft">Chưa có câu hỏi cho nội dung này.</Txt>}
        {!query.isFetching && !!query.data?.length && (
          <Quiz key={query.dataUpdatedAt} questions={query.data} placement={placement} onRestart={() => void query.refetch()} />
        )}
      </JlptScroll>
    </JlptScreen>
  );
}

function Quiz({ questions, placement, onRestart }: {
  questions: JlptPracticeQuestion[];
  placement: boolean;
  onRestart: () => void;
}) {
  const t = useJlptTheme();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [index, setIndex] = useState(0);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const assessment = useMutation({ mutationFn: evaluatePlacement, onSuccess: () => setFinished(true) });
  const question = questions[index];
  const selected = answers[question.id];
  const correctKey = question.correctOptionKey?.trim().toUpperCase();
  const audio = getMediaUrl(question.audioUrl);
  const last = index === questions.length - 1;

  if (finished) {
    const scored = questions.filter((item) => item.correctOptionKey);
    const count = scored.filter((item) => answers[item.id]?.toUpperCase() === item.correctOptionKey?.trim().toUpperCase()).length;
    return (
      <View style={styles.result}>
        <Txt size={12} weight="700" color="accent" style={styles.caps}>{placement ? 'CẤP ĐỘ ĐỀ XUẤT' : 'KẾT QUẢ'}</Txt>
        <Txt size={placement ? 48 : 56} weight="800" style={styles.big}>{placement ? assessment.data : `${count}/${scored.length}`}</Txt>
        {!placement && <Txt color="soft">câu đúng</Txt>}
        <JlptButton solid label="Luyện với bộ câu hỏi mới" onPress={onRestart} />
      </View>
    );
  }

  function next() {
    if (!last) {
      setIndex(index + 1);
      setChecked(false);
      return;
    }
    if (placement) {
      const submission = questions.map((item) => ({ questionId: item.id, selectedOptionKey: answers[item.id] }));
      if (submission.every((answer) => typeof answer.selectedOptionKey === 'string')) assessment.mutate(submission);
    } else {
      setFinished(true);
    }
  }

  return (
    <View style={styles.quiz}>
      <Txt size={13} weight="700" color="soft">Câu {index + 1} / {questions.length}</Txt>
      {question.passageText ? <PassageBlock text={question.passageText} /> : null}
      <QuestionStem number={index + 1} prompt={question.prompt} />
      {audio && <View style={styles.audio}><JlptAudio url={audio} /><Txt size={12} color="soft">{VOICE_CREDIT}</Txt></View>}
      <View style={styles.options}>
        {question.options.map((option, optionIndex) => (
          <OptionRow key={option.key} optionKey={option.key} index={optionIndex} text={option.text} selected={selected === option.key}
            disabled={checked || assessment.isPending} onPress={() => setAnswers((old) => ({ ...old, [question.id]: option.key }))} />
        ))}
      </View>
      {checked && (
        <View style={[styles.note, { backgroundColor: selected?.toUpperCase() === correctKey ? t.goodSurface : t.badSurface }]}>
          <Txt weight="700" color={selected?.toUpperCase() === correctKey ? 'good' : 'bad'} accessibilityLiveRegion="polite">{correctKey
            ? (selected?.toUpperCase() === correctKey ? '✓ Chính xác' : `✕ Đáp án đúng: ${correctKey}`)
            : 'Câu hỏi này chưa có đáp án chấm điểm.'}</Txt>
          {question.explanation ? <RubyText text={question.explanation} style={styles.explain} /> : null}
        </View>
      )}
      {assessment.isError && <Txt color="bad" accessibilityLiveRegion="polite">Chưa chấm được bài xếp lớp. Hãy thử lại.</Txt>}
      {!placement && !checked && question.options.length > 0
        ? <JlptButton solid label="Kiểm tra đáp án" disabled={!selected} onPress={() => setChecked(true)} />
        : <JlptButton solid label={last ? 'Xem kết quả' : 'Câu tiếp theo'}
          disabled={assessment.isPending || (question.options.length > 0 && !selected)} onPress={next} />}
    </View>
  );
}

const styles = StyleSheet.create({
  quiz: { gap: 14 },
  options: { gap: 10 },
  audio: { gap: 6 },
  note: { borderRadius: 16, padding: 14, gap: 6 },
  explain: { fontSize: 16, lineHeight: 30 },
  result: { gap: 12, paddingTop: 12 },
  caps: { letterSpacing: 1 },
  big: { lineHeight: 64 },
});
