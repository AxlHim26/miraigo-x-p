import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { LearnerPanel, useLearnerPalette } from '@/components/ui/learner-glass';
import { ProgressBar } from '@/features/practice/components/jlpt-exam-parts';
import type { JlptAttemptResult, JlptAttemptSectionResult } from '@/features/practice/types/jlpt-schema';

export function useOutcomeColors() {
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

function ScoreRing({ score, max, color }: { score: number; max: number; color: string }) {
  const size = 150;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const share = max > 0 ? Math.min(1, score / max) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#334155" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${circumference * share} ${circumference}`} rotation={-90} originX={size / 2} originY={size / 2} />
      </Svg>
      <ThemedText style={styles.score}>{score}</ThemedText>
      {max > 0 && <ThemedText type="small" style={styles.onNavyMuted}>/ {max}</ThemedText>}
    </View>
  );
}

/** The verdict first, then the total in a ring, then each scoring group against its floor. */
export function ScoreHero({ result }: { result: JlptAttemptResult }) {
  const colors = useOutcomeColors();
  const { totalScaledScore, maxScaledScore, passMark, scoreGroups, missingParts, passed, level } = result;
  const ring = passed ? '#F59E0B' : '#F87171';
  const correct = result.sections.reduce((sum, section) => sum + section.rawScore, 0);
  const total = result.sections.reduce((sum, section) => sum + section.rawMaxScore, 0);
  return (
    <>
      <View style={styles.hero}>
        <ThemedText type="smallBold" style={{ color: ring }}>{passed ? '🎉 CHÚC MỪNG! BẠN ĐÃ ĐẠT (合格)' : 'CHƯA ĐẠT (不合格)'} · {level}</ThemedText>
        <ScoreRing score={totalScaledScore} max={maxScaledScore ?? 0} color={ring} />
        {passMark !== undefined && <ThemedText type="small" style={styles.onNavyMuted}>Điểm đậu tối thiểu: {passMark}{maxScaledScore ? `/${maxScaledScore}` : ''}</ThemedText>}
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <ThemedText type="small" style={styles.onNavyMuted}>Số câu đúng</ThemedText>
            <ThemedText type="smallBold" style={styles.onNavy}>{correct} / {total} câu{total > 0 ? ` (${Math.round((correct / total) * 100)}%)` : ''}</ThemedText>
          </View>
        </View>
      </View>
      {!!scoreGroups?.length && (
        <LearnerPanel>
          <ThemedText type="smallBold">Chi tiết điểm từng phần (dưới mức sàn là không đạt)</ThemedText>
          {scoreGroups.map((group) => (
            <View key={group.code} style={styles.group}>
              <View style={styles.groupHead}>
                <ThemedText type="small" style={styles.groupName}>{scoreGroupNames[group.code] ?? group.code}</ThemedText>
                <ThemedText type="smallBold">{group.score} / {group.maxScore} đ</ThemedText>
                <View style={[styles.badge, { backgroundColor: group.passed ? colors.okSurface : colors.badSurface }]}>
                  <ThemedText type="small" style={{ color: group.passed ? colors.ok : colors.bad }}>{group.passed ? '✓ Đạt' : '✕ Dưới sàn'}</ThemedText>
                </View>
              </View>
              <ScoreBar score={group.score} max={group.maxScore} mark={group.minimum} color={group.passed ? colors.ok : colors.bad} />
              <ThemedText type="small" themeColor="textSecondary">Mức sàn {group.minimum}</ThemedText>
            </View>
          ))}
        </LearnerPanel>
      )}
      {!!missingParts?.length && (
        <ThemedText type="small" themeColor="textSecondary">
          Đề này không có phần {missingParts.map((part) => partNames[part] ?? part).join(', ')} nên điểm đậu được quy đổi theo
          tỉ lệ. Kết quả chỉ để tham khảo.
        </ThemedText>
      )}
    </>
  );
}

/** One section: how many were right, with a bar; tapping opens its answers and explanations. */
export function SectionRow({ section, onPress }: { section: JlptAttemptSectionResult; onPress: () => void }) {
  const palette = useLearnerPalette();
  const wrong = section.questions.filter((question) => !question.correct).length;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${section.title}: đúng ${section.rawScore} trên ${section.rawMaxScore}. Xem đáp án`} onPress={onPress}
      style={({ pressed }) => [styles.sectionRow, { backgroundColor: palette.surface, borderColor: palette.border }, pressed && { opacity: 0.7 }]}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionTitle}>
          <ThemedText type="smallBold">{section.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">Đúng {section.rawScore}/{section.rawMaxScore} · sai hoặc bỏ qua {wrong}</ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ color: palette.accentText }}>Xem đáp án ›</ThemedText>
      </View>
      <ProgressBar label={`${section.title}: số câu đúng`} value={section.rawScore} max={section.rawMaxScore} />
    </Pressable>
  );
}

/** The bar kept at the bottom of the result: sit the exam again, or go through the answers. */
export function ResultActions({ onRetake, onReview }: { onRetake: () => void; onReview: () => void }) {
  const palette = useLearnerPalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.actions, { backgroundColor: palette.surface, borderTopColor: palette.border, paddingBottom: Math.max(10, insets.bottom) }]}>
      <Pressable accessibilityRole="button" onPress={onRetake} style={[styles.action, { borderColor: palette.border }]}>
        <ThemedText type="smallBold" numberOfLines={1}>🔄 Thi lại đề này</ThemedText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onReview} style={[styles.action, styles.actionPrimary]}>
        <ThemedText type="smallBold" style={{ color: '#1F1300' }} numberOfLines={1}>📖 Xem đáp án & Giải thích</ThemedText>
      </Pressable>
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
  sectionRow: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  action: { flex: 1, minHeight: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  actionPrimary: { backgroundColor: '#F59E0B', borderColor: '#F59E0B', flex: 1.4 },
  hero: { backgroundColor: '#1A2B4C', borderRadius: 18, padding: 18, gap: 14, alignItems: 'center' },
  onNavy: { color: '#FFFFFF' },
  onNavyMuted: { color: '#CBD5E1' },
  heroStats: { alignSelf: 'stretch', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#475569', paddingTop: 12, alignItems: 'center' },
  heroStat: { alignItems: 'center', gap: 2 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  explain: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  verdict: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  score: { fontSize: 44, lineHeight: 50, fontWeight: '800', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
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
  prompt: { fontSize: 16, lineHeight: 34, fontWeight: '600' },
  review: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  reviewText: { flex: 1, minWidth: 80 },
  reviewTextStyle: { fontSize: 15, lineHeight: 30 },
  passage: { fontSize: 14, lineHeight: 30 },
  summary: { borderRadius: 14, padding: 12, gap: 4 },
});
