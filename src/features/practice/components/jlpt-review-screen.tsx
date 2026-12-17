import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PassageBlock, QuestionStem, TextControl } from '@/features/practice/components/jlpt-exam-parts';
import { Badge, JlptButton, JlptScreen, JlptScroll, JlptSheet, LoadState, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { RubyText } from '@/features/practice/components/ruby-text';
import { getJlptResult } from '@/features/practice/services/jlpt-service';
import { AMBER, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import type { JlptAttemptResultQuestion } from '@/features/practice/types/jlpt-schema';
import { stripRuby } from '@/features/practice/utils/ruby';
import { parseRouteId } from '@/shared/utils/route-id';

type Filter = 'all' | 'wrong' | 'right';
type Entry = JlptAttemptResultQuestion & { sectionTitle: string; position: number };

/** Answers and explanations, one question at a time: filter by right or wrong, then step through. */
export function JlptReviewScreen() {
  const { attemptId, section } = useLocalSearchParams<{ attemptId: string; section?: string }>();
  const id = parseRouteId(attemptId);
  const sectionId = section ? Number(section) : null;
  const router = useRouter();
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const [index, setIndex] = useState(0);
  const [grid, setGrid] = useState(false);
  const result = useQuery({ queryKey: ['jlpt', 'result', id], queryFn: ({ signal }) => getJlptResult(id!, signal), enabled: id !== null });

  const all = useMemo<Entry[]>(() => (result.data?.sections ?? [])
    .filter((item) => sectionId === null || item.sectionId === sectionId)
    .flatMap((item) => item.questions.map((question, position) => ({ ...question, sectionTitle: item.title, position: position + 1 }))), [result.data, sectionId]);
  const wrong = all.filter((entry) => !entry.correct).length;
  const shown = filter === 'wrong' ? all.filter((entry) => !entry.correct) : filter === 'right' ? all.filter((entry) => entry.correct) : all;
  const at = Math.min(index, Math.max(0, shown.length - 1));
  const current = shown[at];
  const choose = (next: Filter) => { setFilter(next); setIndex(0); };

  return (
    <JlptScreen>
      <ScreenBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/practice/jlpt'))} backLabel="Kết quả" title={result.data?.examTitle}
        right={shown.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Danh sách câu" onPress={() => setGrid(true)} hitSlop={8}><Txt size={14} weight="700" color="white">☰ {at + 1}/{shown.length}</Txt></Pressable> : undefined} />
      <View style={styles.tabs}>
        <Tab label={`Tất cả ${all.length}`} active={filter === 'all'} onPress={() => choose('all')} />
        <Tab label={`Sai ${wrong}`} active={filter === 'wrong'} onPress={() => choose('wrong')} />
        <Tab label={`Đúng ${all.length - wrong}`} active={filter === 'right'} onPress={() => choose('right')} />
      </View>
      <JlptScroll contentStyle={styles.body}>
        <LoadState pending={id !== null && result.isPending} error={result.error} missing={!id} retry={() => void result.refetch()} />
        {result.data && !current && <Txt color="soft">Không có câu nào trong mục này.</Txt>}
        {current && <QuestionAudit entry={current} />}
      </JlptScroll>
      {shown.length > 0 && (
        <View style={[styles.bottom, { backgroundColor: t.surface, borderTopColor: t.rule, paddingBottom: Math.max(12, insets.bottom) }]}>
          <TextControl label="← Câu trước" accessibilityLabel="Câu trước" disabled={at <= 0} onPress={() => setIndex(at - 1)} />
          <Txt size={13} color="soft" weight="700" style={styles.position}>{at + 1} / {shown.length}</Txt>
          <JlptButton solid label="Câu sau →" disabled={at >= shown.length - 1} onPress={() => setIndex(at + 1)} style={styles.next} />
        </View>
      )}
      <JlptSheet visible={grid} onClose={() => setGrid(false)} title="Chuyển nhanh tới câu">
        <View style={styles.grid}>
          {shown.map((entry, position) => (
            <Pressable key={entry.questionId} accessibilityRole="button" accessibilityLabel={`Câu ${position + 1}, ${entry.correct ? 'đúng' : 'sai'}`}
              onPress={() => { setIndex(position); setGrid(false); }}
              style={[styles.cell, { backgroundColor: entry.correct ? t.goodSurface : t.badSurface, borderColor: position === at ? AMBER : 'transparent', borderWidth: 3 }]}>
              <Txt size={16} weight="700" style={{ color: entry.correct ? t.good : t.bad }}>{position + 1}</Txt>
            </Pressable>
          ))}
        </View>
      </JlptSheet>
    </JlptScreen>
  );
}

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const t = useJlptTheme();
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.tab, { backgroundColor: active ? t.accent : t.surface, borderColor: active ? t.accent : t.rule }]}>
      <Txt size={14} weight="700" style={{ color: active ? t.onAccent : t.soft }}>{label}</Txt>
    </Pressable>
  );
}

/** The question with every option as a card: green on the right answer, red on the learner's wrong pick; then a warm note card. */
function QuestionAudit({ entry }: { entry: Entry }) {
  const t = useJlptTheme();
  const skipped = !entry.selectedOptionKey;
  return (
    <View style={styles.audit}>
      <Txt size={12} weight="700" color="soft" style={styles.caps}>{entry.sectionTitle.toUpperCase()}</Txt>
      {entry.passageText ? <PassageBlock text={entry.passageText} /> : null}
      <QuestionStem number={entry.questionNumber ?? entry.position} prompt={entry.prompt} />
      <Badge label={entry.correct ? '✓ Bạn trả lời đúng' : skipped ? '✕ Bạn đã bỏ qua câu này' : '✕ Bạn trả lời sai'} tone={entry.correct ? 'good' : 'bad'} />
      <View style={styles.options}>
        {entry.options.map((option) => {
          const isCorrect = option.key === entry.correctOptionKey;
          const picked = option.key === entry.selectedOptionKey;
          const tone = isCorrect ? t.good : picked ? t.bad : t.soft;
          return (
            <View key={option.key} accessible accessibilityLabel={`${option.key}. ${stripRuby(option.text)}${isCorrect ? ', đáp án đúng' : picked ? ', bạn chọn sai' : ''}`}
              style={[styles.option, { backgroundColor: isCorrect ? t.goodSurface : picked ? t.badSurface : t.surface, borderColor: isCorrect ? t.good : picked ? t.bad : t.rule, borderWidth: isCorrect || picked ? 2 : 1 }]}>
              <View style={[styles.circle, { backgroundColor: isCorrect || picked ? tone : 'transparent', borderColor: tone }]}>
                <Txt size={15} weight="800" style={{ color: isCorrect || picked ? '#FFFFFF' : t.soft }}>{isCorrect ? '✓' : picked ? '✕' : option.key}</Txt>
              </View>
              <View style={styles.optionText}>
                <RubyText text={option.text} style={styles.optionStyle} />
                {(isCorrect || picked) && <Txt size={12} weight="800" style={{ color: tone }}>{isCorrect ? 'Đáp án đúng' : 'Bạn đã chọn'}</Txt>}
              </View>
            </View>
          );
        })}
      </View>
      <View style={[styles.note, { backgroundColor: t.note, borderColor: t.noteRule }]}>
        <Txt size={12} weight="800" style={{ color: t.noteInk }}>💡 Giải thích</Txt>
        <Txt size={15} style={[styles.noteText, { color: t.noteInk }]}>
          {entry.explanation ? stripRuby(entry.explanation) : `Đáp án đúng là ${entry.correctOptionKey}. ${stripRuby(entry.options.find((o) => o.key === entry.correctOptionKey)?.text ?? '')}`}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  tab: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, borderWidth: 1 },
  body: { paddingTop: 6 },
  caps: { letterSpacing: 1 },
  audit: { gap: 14 },
  options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, minHeight: 60 },
  circle: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, minWidth: 0, gap: 2 },
  optionStyle: { fontSize: 17, lineHeight: 32 },
  note: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  noteText: { lineHeight: 24 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  position: { flex: 1, textAlign: 'center' },
  next: { minWidth: 120 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
