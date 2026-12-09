import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LearnerLoadState } from '@/components/ui/learner-detail';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { BarButton, BottomSheet, ExamBar, PassageCard } from '@/features/practice/components/jlpt-exam-parts';
import { useOutcomeColors } from '@/features/practice/components/jlpt-result-parts';
import { RubyText, TextTools } from '@/features/practice/components/ruby-text';
import { getJlptResult } from '@/features/practice/services/jlpt-service';
import type { JlptAttemptResultQuestion } from '@/features/practice/types/jlpt-schema';
import { stripRuby } from '@/features/practice/utils/ruby';
import { parseRouteId } from '@/shared/utils/route-id';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Filter = 'all' | 'wrong' | 'right';
type Entry = JlptAttemptResultQuestion & { sectionTitle: string; position: number };

/** Answers and explanations, one question at a time: filter by right or wrong, then step through. */
export function JlptReviewScreen() {
  const { attemptId, section } = useLocalSearchParams<{ attemptId: string; section?: string }>();
  const id = parseRouteId(attemptId);
  const sectionId = section ? Number(section) : null;
  const router = useRouter();
  const palette = useLearnerPalette();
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
  const current = shown[Math.min(index, Math.max(0, shown.length - 1))];
  const choose = (next: Filter) => { setFilter(next); setIndex(0); };

  return (
    <View style={styles.fill}>
      <ExamBar glyph="◀" backLabel="Kết quả" onBack={() => router.back()}
        title={`Đáp án ${result.data?.examTitle ?? ''}`} badge={result.data?.level}>
        {shown.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Danh sách câu" onPress={() => setGrid(true)} style={styles.gridButton}>
            <ThemedText type="smallBold" style={styles.onNavy}>⊞ {Math.min(index, shown.length - 1) + 1}/{shown.length}</ThemedText>
          </Pressable>
        )}
      </ExamBar>
      <View style={[styles.filters, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <Chip label={`Tất cả (${all.length})`} active={filter === 'all'} onPress={() => choose('all')} />
          <Chip label={`✕ Câu sai (${wrong})`} active={filter === 'wrong'} tone="bad" onPress={() => choose('wrong')} />
          <Chip label={`✓ Câu đúng (${all.length - wrong})`} active={filter === 'right'} tone="ok" onPress={() => choose('right')} />
        </ScrollView>
      </View>
      <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LearnerLoadState pending={id !== null && result.isPending} error={result.error} missing={!id} retry={() => void result.refetch()} />
        {result.data && !current && <ThemedText themeColor="textSecondary">Không có câu nào trong mục này.</ThemedText>}
        {current && <QuestionAudit entry={current} />}
      </ScrollView>
      {shown.length > 0 && (
        <View style={[styles.bottom, { backgroundColor: palette.surface, borderTopColor: palette.border, paddingBottom: Math.max(10, insets.bottom) }]}>
          <BarButton label="◀ Câu trước" accessibilityLabel="Câu trước" disabled={index <= 0} onPress={() => setIndex((i) => Math.max(0, i - 1))} />
          <ThemedText type="smallBold" style={styles.position}>Câu {Math.min(index, shown.length - 1) + 1} / {shown.length}</ThemedText>
          <BarButton label="Câu sau ▶" accessibilityLabel="Câu sau" primary disabled={index >= shown.length - 1} onPress={() => setIndex((i) => Math.min(shown.length - 1, i + 1))} />
        </View>
      )}
      <BottomSheet visible={grid} onClose={() => setGrid(false)} title="Chuyển nhanh tới câu">
        <View style={styles.grid}>
          {shown.map((entry, position) => (
            <Pressable key={entry.questionId} accessibilityRole="button" accessibilityLabel={`Câu ${position + 1}, ${entry.correct ? 'đúng' : 'sai'}`}
              onPress={() => { setIndex(position); setGrid(false); }}
              style={[styles.cell, { backgroundColor: entry.correct ? '#14532D' : '#7F1D1D', borderColor: position === index ? '#F59E0B' : 'transparent' }]}>
              <ThemedText type="smallBold" style={styles.onNavy}>{position + 1}</ThemedText>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

function Chip({ label, active, tone, onPress }: { label: string; active: boolean; tone?: 'ok' | 'bad'; onPress: () => void }) {
  const palette = useLearnerPalette();
  const colors = useOutcomeColors();
  const color = tone === 'bad' ? colors.bad : tone === 'ok' ? colors.ok : palette.accentText;
  const surface = tone === 'bad' ? colors.badSurface : tone === 'ok' ? colors.okSurface : palette.selection;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? surface : palette.surface, borderColor: active ? color : palette.border }]}>
      <ThemedText type="smallBold" style={{ color: active ? color : palette.text }}>{label}</ThemedText>
    </Pressable>
  );
}

/** The question with every option marked: the right one, the learner's wrong pick, or neither; then the explanation. */
function QuestionAudit({ entry }: { entry: Entry }) {
  const palette = useLearnerPalette();
  const colors = useOutcomeColors();
  const skipped = !entry.selectedOptionKey;
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">{entry.sectionTitle} · Câu {entry.questionNumber ?? entry.position}</ThemedText>
      {entry.passageText ? <PassageCard text={entry.passageText} /> : <TextTools />}
      <View style={styles.stem}>
        <ThemedText type="smallBold" style={styles.stemNo}>問 {entry.questionNumber ?? entry.position}</ThemedText>
        <View style={styles.stemText}><RubyText text={entry.prompt} style={styles.prompt} /></View>
      </View>
      <View style={[styles.verdict, { backgroundColor: entry.correct ? colors.okSurface : colors.badSurface }]}>
        <ThemedText type="smallBold" style={{ color: entry.correct ? colors.ok : colors.bad }}>{entry.correct ? '✓ Bạn trả lời đúng' : skipped ? '✕ Bạn đã bỏ qua câu này' : '✕ Bạn trả lời sai'}</ThemedText>
      </View>
      {entry.options.map((option) => {
        const isCorrect = option.key === entry.correctOptionKey;
        const picked = option.key === entry.selectedOptionKey;
        const color = isCorrect ? colors.ok : picked ? colors.bad : palette.text;
        const badge = isCorrect ? '✓ Đáp án đúng' : picked ? '✕ Bạn chọn sai' : '';
        return (
          <View key={option.key} accessible accessibilityLabel={`${option.key}. ${stripRuby(option.text)}${badge ? `, ${badge}` : ''}`}
            style={[styles.option, {
              borderColor: isCorrect ? colors.ok : picked ? colors.bad : palette.border,
              backgroundColor: isCorrect ? colors.okSurface : picked ? colors.badSurface : palette.surface,
              borderWidth: isCorrect || picked ? 2 : 1,
            }]}>
            <View style={[styles.optionNo, { borderColor: color }]}><ThemedText type="smallBold" style={{ color }}>{isCorrect ? '✓' : picked ? '✕' : option.key}</ThemedText></View>
            <View style={styles.stemText}>
              <RubyText text={option.text} style={[styles.optionText, { color }]} />
              {!!badge && <ThemedText type="small" style={{ color }}>{badge}</ThemedText>}
            </View>
          </View>
        );
      })}
      <View style={[styles.explain, { backgroundColor: palette.dark ? '#2A2410' : '#FFFBEB', borderColor: palette.dark ? '#5C4A12' : '#FDE68A' }]}>
        <ThemedText type="smallBold" style={{ color: palette.dark ? '#FCD34D' : '#92400E' }}>💡 GIẢI THÍCH CHI TIẾT</ThemedText>
        <ThemedText type="small" style={{ color: palette.dark ? '#FEF3C7' : '#451A03' }}>
          {entry.explanation ? stripRuby(entry.explanation) : `Đáp án đúng là ${entry.correctOptionKey}. ${stripRuby(entry.options.find((o) => o.key === entry.correctOptionKey)?.text ?? '')}`}
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { padding: 16, gap: 12 },
  onNavy: { color: '#FFFFFF' },
  gridButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  filters: { borderBottomWidth: StyleSheet.hairlineWidth },
  filterRow: { gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  stem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stemNo: { color: '#2563EB', fontSize: 20, lineHeight: 36 },
  stemText: { flex: 1, minWidth: 0, gap: 2 },
  prompt: { fontSize: 18, lineHeight: 36, fontWeight: '600' },
  verdict: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  option: { minHeight: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  optionNo: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 17, lineHeight: 34 },
  explain: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  position: { flex: 1, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
