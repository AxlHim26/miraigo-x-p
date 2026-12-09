import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PassageBlock, QuestionStem, TextControl } from '@/features/practice/components/jlpt-exam-parts';
import { InkButton, LoadState, PaperScreen, PaperScroll, PaperSheet, Rule, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { RubyText } from '@/features/practice/components/ruby-text';
import { getJlptResult } from '@/features/practice/services/jlpt-service';
import { CIRCLED, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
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
    <PaperScreen>
      <ScreenBar onBack={() => router.back()} backLabel="Kết quả" title={result.data?.examTitle}
        right={shown.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Danh sách câu" onPress={() => setGrid(true)} hitSlop={8}><Txt size={14} weight="700">☰ {at + 1}/{shown.length}</Txt></Pressable> : undefined} />
      <View style={[styles.tabs, { borderBottomColor: t.rule }]}>
        <Tab label={`Tất cả ${all.length}`} active={filter === 'all'} onPress={() => choose('all')} />
        <Tab label={`Sai ${wrong}`} active={filter === 'wrong'} onPress={() => choose('wrong')} />
        <Tab label={`Đúng ${all.length - wrong}`} active={filter === 'right'} onPress={() => choose('right')} />
      </View>
      <PaperScroll contentStyle={styles.body}>
        <LoadState pending={id !== null && result.isPending} error={result.error} missing={!id} retry={() => void result.refetch()} />
        {result.data && !current && <Txt color="soft">Không có câu nào trong mục này.</Txt>}
        {current && <QuestionAudit entry={current} />}
      </PaperScroll>
      {shown.length > 0 && (
        <View style={[styles.bottom, { backgroundColor: t.paper, borderTopColor: t.ink, paddingBottom: Math.max(12, insets.bottom) }]}>
          <TextControl label="← Câu trước" accessibilityLabel="Câu trước" disabled={at <= 0} onPress={() => setIndex(at - 1)} />
          <Txt size={13} color="soft" weight="700" style={styles.position}>{at + 1} / {shown.length}</Txt>
          <InkButton solid label="Câu sau →" disabled={at >= shown.length - 1} onPress={() => setIndex(at + 1)} style={styles.next} />
        </View>
      )}
      <PaperSheet visible={grid} onClose={() => setGrid(false)} title="Chuyển nhanh tới câu">
        <View style={styles.grid}>
          {shown.map((entry, position) => (
            <Pressable key={entry.questionId} accessibilityRole="button" accessibilityLabel={`Câu ${position + 1}, ${entry.correct ? 'đúng' : 'sai'}`}
              onPress={() => { setIndex(position); setGrid(false); }}
              style={[styles.cell, { borderColor: position === at ? t.ink : t.rule, borderWidth: position === at ? 2.5 : 1 }]}>
              <Txt serif size={17} weight="700">{position + 1}</Txt>
              <View style={[styles.cellMark, { backgroundColor: entry.correct ? t.matsu : t.shu }]} />
            </Pressable>
          ))}
        </View>
      </PaperSheet>
    </PaperScreen>
  );
}

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const t = useJlptTheme();
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.tab, { borderBottomColor: active ? t.shu : 'transparent' }]}>
      <Txt size={14} weight="700" color={active ? 'ink' : 'soft'}>{label}</Txt>
    </Pressable>
  );
}

/** The question with every option annotated like a teacher's markup: 正 on the right answer, ✕ on the learner's wrong pick; then a margin note. */
function QuestionAudit({ entry }: { entry: Entry }) {
  const t = useJlptTheme();
  const skipped = !entry.selectedOptionKey;
  return (
    <View style={styles.audit}>
      <Txt size={12} weight="700" color="soft" style={styles.caps}>{entry.sectionTitle.toUpperCase()}</Txt>
      {entry.passageText ? <PassageBlock text={entry.passageText} /> : null}
      <QuestionStem number={entry.questionNumber ?? entry.position} prompt={entry.prompt} />
      <Txt size={14} weight="700" color={entry.correct ? 'matsu' : 'shu'}>
        {entry.correct ? '✓ Bạn trả lời đúng' : skipped ? '✕ Bạn đã bỏ qua câu này' : '✕ Bạn trả lời sai'}
      </Txt>
      <View>
        <Rule />
        {entry.options.map((option, optionIndex) => {
          const isCorrect = option.key === entry.correctOptionKey;
          const picked = option.key === entry.selectedOptionKey;
          const tag = isCorrect ? '正解' : picked ? 'あなたの答え' : '';
          const color = isCorrect ? 'matsu' : picked ? 'shu' : 'ink';
          return (
            <View key={option.key} accessible accessibilityLabel={`${option.key}. ${stripRuby(option.text)}${isCorrect ? ', đáp án đúng' : picked ? ', bạn chọn sai' : ''}`}
              style={[styles.option, { borderBottomColor: t.rule, backgroundColor: isCorrect ? t.paperDeep : 'transparent' }]}>
              {(isCorrect || picked) && <View style={[styles.optionMark, { backgroundColor: isCorrect ? t.matsu : t.shu }]} />}
              <Txt serif size={30} color={color} style={styles.circled}>{isCorrect ? '◎' : picked ? '✕' : (CIRCLED[optionIndex] ?? option.key)}</Txt>
              <View style={styles.optionText}>
                <RubyText text={option.text} style={[styles.optionStyle, { opacity: isCorrect || picked ? 1 : 0.7 }]} />
                {!!tag && <Txt size={12} weight="800" color={color} style={styles.caps}>{isCorrect ? 'ĐÁP ÁN ĐÚNG' : 'BẠN ĐÃ CHỌN'}</Txt>}
              </View>
            </View>
          );
        })}
      </View>
      <View style={[styles.note, { borderLeftColor: t.shu }]}>
        <Txt size={12} weight="800" color="shu" style={styles.caps}>解説 · GIẢI THÍCH</Txt>
        <Txt serif size={16} style={styles.noteText}>
          {entry.explanation ? stripRuby(entry.explanation) : `Đáp án đúng là ${entry.correctOptionKey}. ${stripRuby(entry.options.find((o) => o.key === entry.correctOptionKey)?.text ?? '')}`}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 26, paddingHorizontal: 22, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, marginBottom: -StyleSheet.hairlineWidth },
  body: { paddingTop: 18 },
  caps: { letterSpacing: 1.4 },
  audit: { gap: 18 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 64 },
  optionMark: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  circled: { width: 38, textAlign: 'center', lineHeight: 40 },
  optionText: { flex: 1, minWidth: 0, gap: 2 },
  optionStyle: { fontSize: 18, lineHeight: 36 },
  note: { borderLeftWidth: 3, paddingLeft: 16, gap: 6 },
  noteText: { lineHeight: 28 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 2 },
  position: { flex: 1, textAlign: 'center' },
  next: { minWidth: 120 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 48, height: 48, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  cellMark: { position: 'absolute', bottom: 3, width: 14, height: 3 },
});
