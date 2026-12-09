import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LearnerPanel, useLearnerPalette } from '@/components/ui/learner-glass';
import { ProgressBar } from '@/features/practice/components/jlpt-exam-parts';
import type { JlptAttemptResult, JlptAttemptResultQuestion, JlptAttemptSectionResult } from '@/features/practice/types/jlpt-schema';

function useOutcomeColors() {
  const palette = useLearnerPalette();
  return {
    ok: palette.dark ? '#86EFAC' : '#15803D',
    okSurface: palette.dark ? '#14301F' : '#E8F6EC',
    bad: palette.danger,
    badSurface: palette.dark ? '#3A1C1A' : '#FCEBEA',
  };
}

const scoreGroupNames: Record<string, string> = {
  KNOWLEDGE: 'Kiến thức ngôn ngữ (từ vựng, ngữ pháp)',
  KNOWLEDGE_READING: 'Kiến thức ngôn ngữ và đọc hiểu',
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
};
const partNames: Record<string, string> = { KNOWLEDGE: 'từ vựng và ngữ pháp', READING: 'đọc hiểu', LISTENING: 'nghe hiểu' };

/** A score bar with a tick at the minimum needed to pass. */
function ScoreBar({ score, max, mark, color }: { score: number; max: number; mark?: number; color: string }) {
  const palette = useLearnerPalette();
  const share = max > 0 ? Math.min(1, score / max) : 0;
  const markShare = mark !== undefined && max > 0 ? Math.min(1, mark / max) : undefined;
  return (
    <View style={[styles.track, { backgroundColor: palette.selection }]}>
      <View style={[styles.fill, { backgroundColor: color, width: `${share * 100}%` }]} />
      {markShare !== undefined && <View style={[styles.tick, { left: `${markShare * 100}%`, backgroundColor: palette.text }]} />}
    </View>
  );
}

/** The verdict first, then the total against the pass mark, then each scoring group against its floor. */
export function ScoreHero({ result }: { result: JlptAttemptResult }) {
  const palette = useLearnerPalette();
  const colors = useOutcomeColors();
  const { totalScaledScore, maxScaledScore, passMark, scoreGroups, missingParts, passed, level } = result;
  const tone = passed ? colors.ok : colors.bad;
  const correct = result.sections.reduce((sum, section) => sum + section.rawScore, 0);
  const total = result.sections.reduce((sum, section) => sum + section.rawMaxScore, 0);
  return (
    <LearnerPanel>
      <View style={[styles.verdict, { backgroundColor: passed ? colors.okSurface : colors.badSurface }]}>
        <ThemedText type="smallBold" style={{ color: tone }}>{passed ? '✓ Đạt' : '✗ Chưa đạt'} · {level}</ThemedText>
      </View>
      <View style={styles.scoreRow}>
        <ThemedText style={[styles.score, { color: tone }]}>{totalScaledScore}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.scoreMax}>{maxScaledScore ? `/ ${maxScaledScore} điểm` : 'điểm'}</ThemedText>
      </View>
      {maxScaledScore ? <ScoreBar score={totalScaledScore} max={maxScaledScore} mark={passMark} color={tone} /> : null}
      {passMark !== undefined && (
        <ThemedText type="small" themeColor="textSecondary">Vạch đậu: {passMark} điểm, và không phần nào dưới mức sàn.</ThemedText>
      )}
      <ThemedText type="small" themeColor="textSecondary">Đúng {correct} / {total} câu</ThemedText>
      {!!scoreGroups?.length && (
        <View style={[styles.groups, { borderTopColor: palette.border }]}>
          {scoreGroups.map((group) => (
            <View key={group.code} style={styles.group}>
              <View style={styles.groupHead}>
                <ThemedText type="small" style={styles.groupName}>{scoreGroupNames[group.code] ?? group.code}</ThemedText>
                <ThemedText type="smallBold" style={{ color: group.passed ? colors.ok : colors.bad }}>
                  {group.passed ? '✓' : '✗'} {group.score}/{group.maxScore}
                </ThemedText>
              </View>
              <ScoreBar score={group.score} max={group.maxScore} mark={group.minimum} color={group.passed ? colors.ok : colors.bad} />
              <ThemedText type="small" themeColor="textSecondary">Mức sàn {group.minimum}</ThemedText>
            </View>
          ))}
        </View>
      )}
      {!!missingParts?.length && (
        <ThemedText type="small" themeColor="textSecondary">
          Đề này không có phần {missingParts.map((part) => partNames[part] ?? part).join(', ')} nên điểm đậu được quy đổi theo
          tỉ lệ. Kết quả chỉ để tham khảo.
        </ThemedText>
      )}
    </LearnerPanel>
  );
}

/** Each section as a row with its accuracy; tap to open the question-by-question review. */
export function SectionReview({ section, open, onToggle }: { section: JlptAttemptSectionResult; open: boolean; onToggle: () => void }) {
  const palette = useLearnerPalette();
  const [onlyWrong, setOnlyWrong] = useState(false);
  const wrong = section.questions.filter((question) => !question.correct).length;
  const shown = onlyWrong ? section.questions.filter((question) => !question.correct) : section.questions;
  return (
    <LearnerPanel>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        accessibilityLabel={`${section.title}: đúng ${section.rawScore} trên ${section.rawMaxScore}, ${open ? 'thu gọn' : 'xem chi tiết'}`}
        onPress={onToggle} style={styles.sectionHead}>
        <View style={styles.sectionTitle}>
          <ThemedText type="smallBold">{section.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Đúng {section.rawScore}/{section.rawMaxScore} · sai hoặc bỏ qua {wrong}</ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: palette.accentText }}>{open ? 'Thu gọn ▲' : 'Chi tiết ▼'}</ThemedText>
      </Pressable>
      <ProgressBar label={`${section.title}: số câu đúng`} value={section.rawScore} max={section.rawMaxScore} />
      {open && (
        <>
          <View style={styles.filter}>
            <FilterChip label={`Tất cả (${section.questions.length})`} active={!onlyWrong} onPress={() => setOnlyWrong(false)} />
            <FilterChip label={`Chỉ câu sai (${wrong})`} active={onlyWrong} onPress={() => setOnlyWrong(true)} />
          </View>
          {shown.length === 0 && <ThemedText type="small" themeColor="textSecondary">Không có câu sai nào trong phần này.</ThemedText>}
          {shown.map((question) => <QuestionReview key={question.questionId} question={question} fallbackNumber={section.questions.indexOf(question) + 1} />)}
        </>
      )}
    </LearnerPanel>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const palette = useLearnerPalette();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? palette.selection : palette.surface, borderColor: active ? palette.accentText : palette.border }]}>
      <ThemedText type="small" style={{ color: active ? palette.accentText : palette.text }}>{label}</ThemedText>
    </Pressable>
  );
}

/** One question: the verdict, then every option marked as correct, picked-but-wrong, or neither. */
function QuestionReview({ question, fallbackNumber }: { question: JlptAttemptResultQuestion; fallbackNumber: number }) {
  const palette = useLearnerPalette();
  const colors = useOutcomeColors();
  const skipped = !question.selectedOptionKey;
  const tone = question.correct ? colors.ok : colors.bad;
  return (
    <View style={[styles.question, { borderColor: palette.border, borderLeftColor: tone }]}>
      <ThemedText type="smallBold" style={{ color: tone }}>
        Câu {question.questionNumber ?? fallbackNumber} · {question.correct ? 'Đúng' : skipped ? 'Bỏ qua' : 'Sai'}
      </ThemedText>
      {question.passageText ? <ThemedText type="small" themeColor="textSecondary" numberOfLines={4}>{question.passageText}</ThemedText> : null}
      <ThemedText selectable style={styles.prompt}>{question.prompt}</ThemedText>
      {question.options.map((option) => {
        const isCorrect = option.key === question.correctOptionKey;
        const picked = option.key === question.selectedOptionKey;
        const color = isCorrect ? colors.ok : picked ? colors.bad : palette.text;
        const mark = isCorrect ? 'Đáp án đúng' : picked ? 'Bạn đã chọn' : '';
        return (
          <View key={option.key} accessible accessibilityLabel={`${option.key}. ${option.text}${mark ? `, ${mark}` : ''}`}
            style={[styles.review, {
              borderColor: isCorrect ? colors.ok : picked ? colors.bad : palette.border,
              backgroundColor: isCorrect ? colors.okSurface : picked ? colors.badSurface : 'transparent',
            }]}>
            <ThemedText type="smallBold" style={{ color }}>{option.key}</ThemedText>
            <ThemedText style={[styles.reviewText, { color }]}>{option.text}</ThemedText>
            {!!mark && <ThemedText type="small" style={{ color }}>{mark}</ThemedText>}
          </View>
        );
      })}
      {question.explanation ? <ThemedText type="small" themeColor="textSecondary">{question.explanation}</ThemedText> : null}
    </View>
  );
}

/** Shown before submitting: what is still unanswered, so a mis-tap does not hand in an unfinished paper. */
export function SubmitSummary({ answered, total }: { answered: number; total: number }) {
  const colors = useOutcomeColors();
  const missing = total - answered;
  return (
    <View style={[styles.summary, { backgroundColor: missing > 0 ? colors.badSurface : colors.okSurface }]}>
      <ThemedText type="smallBold" style={{ color: missing > 0 ? colors.bad : colors.ok }}>
        {missing > 0 ? `Còn ${missing} câu chưa trả lời` : 'Đã trả lời tất cả câu hỏi'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">Đã chọn {answered} / {total} câu. Sau khi nộp sẽ không sửa được.</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  verdict: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  score: { fontSize: 52, lineHeight: 60, fontWeight: '800', fontVariant: ['tabular-nums'] },
  scoreMax: { fontSize: 18 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 2 },
  groups: { gap: 14, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, marginTop: 4 },
  group: { gap: 6 },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  groupName: { flex: 1, minWidth: 0 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  sectionTitle: { flex: 1, minWidth: 0, gap: 2 },
  filter: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8, minHeight: 36, justifyContent: 'center' },
  question: { gap: 8, borderWidth: StyleSheet.hairlineWidth, borderLeftWidth: 4, borderRadius: 14, padding: 12, marginTop: 6 },
  prompt: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  review: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  reviewText: { flex: 1, minWidth: 80, fontSize: 15, lineHeight: 22 },
  summary: { borderRadius: 14, padding: 12, gap: 4 },
});
