import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLearnerProfile } from '@/features/auth/profile/use-learner-profile';
import { grammarLevels, grammarPoints } from '@/features/grammar/data/catalog';
import { useGrammarStudy } from '@/features/grammar/hooks/use-grammar-study';
import { InkButton, LevelTabs, LoadState, Masthead, PaperScreen, PaperScroll, Rule, RuleRow, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { getPublishedExams, type JlptExam } from '@/features/practice/services/jlpt-service';
import { KANJI_NUMBERS, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import { vocabularySessionHref } from '@/features/vocabulary/data/vocabulary-study';
import { useVocabularyCatalog, vocabularyLevels, type VocabularyLevel } from '@/features/vocabulary/hooks/use-vocabulary-data';
import { useDeviceBookmark } from '@/shared/hooks/use-device-bookmark';

const levels = [...vocabularyLevels];
const kinds = [
  { id: 'vocab', ja: '語彙', label: 'Từ vựng', note: 'Ôn theo chủ đề' },
  { id: 'grammar', ja: '文法', label: 'Ngữ pháp', note: 'Mẫu câu và bài tập' },
  { id: 'jlpt', ja: '試験', label: 'JLPT', note: 'Từng kỹ năng và đề thi thử' },
] as const;
const tools: { ja: string; title: string; note: string; href: Href }[] = [
  { ja: '話', title: 'AI Chat', note: 'Nhắn tin và gọi thoại theo tình huống', href: '/practice/chat' },
  { ja: '声', title: 'Luyện nói', note: 'Shadowing, hội thoại và phát âm', href: '/practice/speaking' },
  { ja: '復', title: 'Ôn tập tổng hợp', note: 'Từ vựng · Ngữ pháp · JLPT', href: '/practice/review' },
  { ja: '暦', title: 'Lịch luyện tập', note: 'Hoạt động học trong tuần', href: '/practice/plan' },
  { ja: '藏', title: 'Đề yêu thích', note: 'Các đề thi JLPT đã lưu', href: '/practice/saved' },
];
const getLevel = (level?: string) => levels.find((item) => item === level) ?? levels[0];
const pointsAt = (level: VocabularyLevel) => grammarPoints.filter((item) => item.levelId === grammarLevels.find((entry) => entry.level === level)?.id);
const drill = (level: VocabularyLevel, lesson?: string) => ({ pathname: '/practice/drill' as const, params: { level, ...(lesson ? { lesson } : {}) } });
const jlptQuiz = (level: VocabularyLevel, type: string): Href => ({ pathname: '/practice/jlpt/[level]/quiz', params: { level, type } });

/** The practice hub: the chosen level and how far through its grammar you are, then the ways to practise, as a ruled index. */
export function PracticeHome() {
  const router = useRouter();
  const t = useJlptTheme();
  const profile = useLearnerProfile();
  const [selected, setLevel] = useState<VocabularyLevel>();
  const level = selected ?? profile.data.currentLevel;
  const { state, ready } = useGrammarStudy();
  const points = pointsAt(level);
  const done = points.filter((point) => state.entries[point.id]?.lastGrade !== undefined).length;
  const share = ready && points.length ? done / points.length : 0;
  return (
    <PaperScreen>
      <PaperScroll contentStyle={styles.hubBody}>
        <Masthead kicker="日本語の練習" title="Luyện tập" note="Chọn cấp độ, rồi chọn cách luyện." />
        <LevelTabs options={levels} current={level} onSelect={setLevel} />
        <View style={styles.progress}>
          <View style={styles.progressRow}>
            <Txt serif size={64} weight="800" style={styles.big}>{Math.round(share * 100)}<Txt serif size={26} color="soft" weight="600">%</Txt></Txt>
            <Txt size={13} color="soft" style={styles.progressNote}>Tiến độ ngữ pháp {level} · {done}/{points.length} mẫu đã luyện</Txt>
          </View>
          <View style={[styles.line, { backgroundColor: t.rule }]}><View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: t.shu }} /></View>
          <InkButton solid label={`Luyện ngữ pháp ${level}`} onPress={() => router.push(drill(level))} />
        </View>

        <Txt size={12} weight="700" color="soft" style={styles.caps}>THEO NỘI DUNG</Txt>
        <Rule strong />
        {kinds.map((kind, index) => (
          <RuleRow key={kind.id} index={KANJI_NUMBERS[index]} title={`${kind.ja} · ${kind.label}`} meta={kind.note} right={<Txt size={18} color="soft">→</Txt>}
            onPress={() => router.push({ pathname: '/practice/catalog', params: { kind: kind.id, level } })} />
        ))}

        <Txt size={12} weight="700" color="soft" style={styles.caps}>CÔNG CỤ</Txt>
        <Rule strong />
        {tools.map((tool) => (
          <RuleRow key={tool.title} title={tool.title} meta={tool.note} right={<Txt size={18} color="soft">→</Txt>}
            onPress={() => router.push(tool.href.toString().includes('review') ? { pathname: '/practice/review', params: { level } } : tool.href)} />
        ))}
      </PaperScroll>
    </PaperScreen>
  );
}

/** One kind of practice at a level: its topics as ruled lines. */
export function PracticeCatalogPaper() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string; level?: string }>();
  const kind = kinds.find((item) => item.id === params.kind) ?? kinds[0];
  const [level, setLevel] = useState(getLevel(params.level));
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace('/practice')} backLabel="Luyện tập" />
      <PaperScroll>
        <Masthead kicker={`${kind.ja} · ${level}`} title={kind.label} />
        <LevelTabs options={levels} current={level} onSelect={setLevel} />
        <View style={styles.list}>
          {kind.id === 'vocab' ? <VocabularyTopics level={level} /> : kind.id === 'grammar' ? <GrammarTopics level={level} /> : (
            <>
              <Rule strong />
              <RuleRow title="語彙 · Từ vựng" meta="Kiến thức từ vựng, chữ Hán" right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push(jlptQuiz(level, 'LANGUAGE_KNOWLEDGE'))} />
              <RuleRow title="文法 · Ngữ pháp" meta="Mẫu câu và cấu trúc" right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push(jlptQuiz(level, 'GRAMMAR_KNOWLEDGE'))} />
              <RuleRow title="読解 · Đọc hiểu" meta="Đoạn văn và câu hỏi đọc hiểu" right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push({ pathname: '/practice/reading-quiz', params: { level } })} />
              <RuleRow title="聴解 · Nghe hiểu" meta="Nghe và chọn đáp án" right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push(jlptQuiz(level, 'LISTENING'))} />
              <RuleRow title="模擬試験 · Đề thi thử" meta="Có đồng hồ, chấm điểm theo thang JLPT" right={<Txt size={18} color="shu" weight="700">→</Txt>}
                onPress={() => router.push({ pathname: '/practice/saved', params: { level, all: '1' } })} />
            </>
          )}
        </View>
      </PaperScroll>
    </PaperScreen>
  );
}

function VocabularyTopics({ level }: { level: VocabularyLevel }) {
  const router = useRouter();
  const query = useVocabularyCatalog();
  const courses = query.data?.pages.flatMap((page) => page.courses).filter((course) => course.level?.toUpperCase() === level) ?? [];
  return (
    <>
      <LoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      <Rule strong />
      <RuleRow title="Tất cả" meta={courses.length ? `${level} · ${courses.reduce((sum, course) => sum + course.totalWords, 0)} từ đã tải` : level}
        right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push(vocabularySessionHref('quiz', level))} />
      {courses.map((course) => (
        <RuleRow key={course.id} title={course.title} meta={`${course.totalWords} từ`} right={<Txt size={18} color="soft">→</Txt>}
          onPress={() => router.push(vocabularySessionHref('quiz', level, course.id))} />
      ))}
      {query.hasNextPage && <InkButton label={query.isFetchingNextPage ? 'Đang tải…' : 'Tải thêm chủ đề'} disabled={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} style={styles.more} />}
    </>
  );
}

function GrammarTopics({ level }: { level: VocabularyLevel }) {
  const router = useRouter();
  const points = pointsAt(level);
  const lessons = [...new Set(points.map((point) => point.lesson))];
  return (
    <>
      <Rule strong />
      <RuleRow title="Tất cả" meta={`${points.length} mẫu`} right={<Txt size={18} color="soft">→</Txt>} onPress={() => router.push(drill(level))} />
      {lessons.map((lesson) => {
        const group = points.filter((point) => point.lesson === lesson);
        return <RuleRow key={lesson} title={`Bài ${lesson}`} meta={`${group.length} mẫu · ${group[0].title}`} right={<Txt size={18} color="soft">→</Txt>}
          onPress={() => router.push(drill(level, String(lesson)))} />;
      })}
    </>
  );
}

/** The published exams: all of a level's mock exams, or only the ones saved on this device. */
export function PracticeSavedExamsPaper() {
  const router = useRouter();
  const { all, level } = useLocalSearchParams<{ all?: string; level?: string }>();
  const query = useQuery({ queryKey: ['jlpt', 'published-exams'], queryFn: getPublishedExams });
  const exams = query.data?.filter((exam) => !level || exam.level.toUpperCase() === level) ?? [];
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace(level && all ? { pathname: '/practice/catalog', params: { kind: 'jlpt', level } } : '/practice')} backLabel={all ? 'JLPT' : 'Luyện tập'} />
      <PaperScroll>
        <Masthead kicker={all ? `模擬試験 · ${level ?? 'JLPT'}` : '蔵 · LƯU'} title={all ? `Đề thi thử JLPT ${level ?? ''}`.trim() : 'Đề yêu thích'}
          note={!all ? 'Các đề đã đánh dấu trong thư viện đề thi.' : undefined} />
        <LoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
        {query.isSuccess && !exams.length && <Txt color="soft">Chưa có đề được công bố.</Txt>}
        {exams.length > 0 && <Rule strong />}
        {exams.map((exam) => <ExamLine key={exam.id} exam={exam} showAll={all === '1'} />)}
      </PaperScroll>
    </PaperScreen>
  );
}

function ExamLine({ exam, showAll }: { exam: JlptExam; showAll: boolean }) {
  const router = useRouter();
  const bookmark = useDeviceBookmark('jlpt.' + exam.id);
  if (!showAll && !bookmark.saved) return null;
  return (
    <RuleRow title={exam.title} meta={`${exam.level} · ${exam.totalDurationMinutes} phút`}
      onPress={() => router.push({ pathname: '/practice/jlpt/exam/[examId]', params: { examId: exam.id } })}
      right={(
        <Pressable accessibilityRole="button" accessibilityLabel={bookmark.saved ? 'Bỏ lưu đề' : 'Lưu đề'} disabled={!bookmark.enabled} onPress={bookmark.toggle} hitSlop={10} style={styles.bookmark}>
          <Txt size={24} color={bookmark.saved ? 'shu' : 'soft'}>{bookmark.saved ? '★' : '☆'}</Txt>
        </Pressable>
      )} />
  );
}

const styles = StyleSheet.create({
  hubBody: { paddingBottom: 130 },
  progress: { gap: 14, paddingTop: 22 },
  progressRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  big: { lineHeight: 70 },
  progressNote: { flex: 1, textAlign: 'right', paddingBottom: 8 },
  line: { height: 6, borderRadius: 1, overflow: 'hidden' },
  caps: { letterSpacing: 1.6, marginTop: 34, marginBottom: 8 },
  list: { marginTop: 20 },
  more: { marginTop: 18 },
  bookmark: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
