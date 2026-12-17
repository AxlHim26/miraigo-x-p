import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, JlptButton, ListCard, Txt } from '@/features/practice/components/jlpt-ui';
import { AMBER, NAVY, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import type { JlptAttemptResult, JlptAttemptSectionResult } from '@/features/practice/types/jlpt-schema';

const web = Platform.OS === 'web';

const scoreGroupNames: Record<string, string> = {
  KNOWLEDGE: 'Kiến thức ngôn ngữ (từ vựng, ngữ pháp)',
  KNOWLEDGE_READING: 'Kiến thức ngôn ngữ và đọc hiểu',
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
};
const partNames: Record<string, string> = { KNOWLEDGE: 'từ vựng và ngữ pháp', READING: 'đọc hiểu', LISTENING: 'nghe hiểu' };

/** A bar filled to the score, with an amber tick where the pass mark (or floor) is. */
function Scale({ score, max, mark, color, track }: { score: number; max: number; mark?: number; color: string; track: string }) {
  const share = max > 0 ? Math.min(1, score / max) : 0;
  const markShare = mark !== undefined && max > 0 ? Math.min(1, mark / max) : undefined;
  return (
    <View style={styles.scaleWrap}>
      <View style={[styles.scale, { backgroundColor: track }]}>
        <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: color, borderRadius: 4 }} />
      </View>
      {markShare !== undefined && <View style={[styles.tick, { left: `${markShare * 100}%`, backgroundColor: AMBER }]} />}
    </View>
  );
}

/** A navy card with the score in large white numerals and the verdict, then a card for each scoring group. */
export function ScoreHero({ result }: { result: JlptAttemptResult }) {
  const { totalScaledScore, maxScaledScore, passMark, scoreGroups, missingParts, passed } = result;
  const t = useJlptTheme();
  const correct = result.sections.reduce((sum, section) => sum + section.rawScore, 0);
  const total = result.sections.reduce((sum, section) => sum + section.rawMaxScore, 0);
  return (
    <View style={styles.hero}>
      <View style={web ? [styles.webHero, { borderColor: t.rule }] : styles.heroCard}>
        <View style={styles.heroTop}>
          <View accessible accessibilityLabel={`${totalScaledScore}${maxScaledScore ? ` trên ${maxScaledScore}` : ''} điểm, ${passed ? 'đạt' : 'chưa đạt'}`} style={styles.scoreRow}>
            <Txt size={56} weight={web ? '700' : '800'} color={web ? 'ink' : 'white'} style={[styles.score, web && { color: passed ? t.good : t.bad }]}>{totalScaledScore}</Txt>
            {maxScaledScore ? <Txt size={20} weight="600" color={web ? 'soft' : 'mutedWhite'}>/{maxScaledScore}</Txt> : null}
          </View>
          <Badge label={passed ? 'Đạt' : 'Chưa đạt'} tone={passed ? 'good' : 'bad'} />
        </View>
        {maxScaledScore ? <Scale score={totalScaledScore} max={maxScaledScore} mark={passMark} color={web ? (passed ? t.good : t.bad) : passed ? '#34D399' : '#F87171'} track={web ? t.rule : 'rgba(255,255,255,0.18)'} /> : null}
        <View style={styles.heroNote}>
          {passMark !== undefined && <Txt size={13} color={web ? 'soft' : 'mutedWhite'}>Điểm đậu {passMark}/{maxScaledScore ?? '—'}, và không mục nào dưới mức sàn.</Txt>}
          <Txt size={13} color={web ? 'soft' : 'mutedWhite'}>Đúng {correct}/{total} câu{total > 0 ? ` · ${Math.round((correct / total) * 100)}%` : ''}</Txt>
        </View>
      </View>
      {!!scoreGroups?.length && (
        <View style={styles.groups}>
          <Txt size={12} weight="700" color="soft" style={styles.caps}>ĐIỂM THEO TỪNG MỤC</Txt>
          {scoreGroups.map((group) => (
            <View key={group.code} style={[web ? styles.webGroup : styles.group, { backgroundColor: t.surface, borderColor: t.rule }]}>
              <View style={styles.groupHead}>
                <Txt size={15} weight="700" style={styles.groupName}>{scoreGroupNames[group.code] ?? group.code}</Txt>
                <Txt size={15} weight="800" style={styles.numerals}>{group.score}/{group.maxScore}</Txt>
              </View>
              <Scale score={group.score} max={group.maxScore} mark={group.minimum} color={group.passed ? t.good : t.bad} track={t.rule} />
              <Txt size={13} weight="700" color={group.passed ? 'good' : 'bad'}>
                {group.passed ? `✓ Đạt (mức sàn ${group.minimum})` : `✕ Dưới mức sàn ${group.minimum}`}
              </Txt>
            </View>
          ))}
        </View>
      )}
      {!!missingParts?.length && (
        <Txt size={13} color="soft">
          Đề này không có phần {missingParts.map((part) => partNames[part] ?? part).join(', ')} nên điểm đậu được quy đổi theo tỉ lệ. Kết quả chỉ để tham khảo.
        </Txt>
      )}
    </View>
  );
}

/** One section of the exam as a card: its number, how it went, and a way into its answers. */
export function SectionRow({ section, index, onPress }: { section: JlptAttemptSectionResult; index: number; onPress: () => void }) {
  const t = useJlptTheme();
  const wrong = section.questions.filter((question) => !question.correct).length;
  return (
    <ListCard index={String(index + 1)} title={section.title}
      meta={`Đúng ${section.rawScore}/${section.rawMaxScore} · sai hoặc bỏ qua ${wrong}`} onPress={onPress}
      accessibilityLabel={`${section.title}: đúng ${section.rawScore} trên ${section.rawMaxScore}. Xem đáp án`}
      right={<Txt size={13} weight="700" style={{ color: t.accent }}>Đáp án →</Txt>} />
  );
}

/** Fixed at the bottom of the result: sit the exam again, or read through the answers. */
export function ResultActions({ onRetake, onReview }: { onRetake: () => void; onReview: () => void }) {
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.actions, { backgroundColor: t.surface, borderTopColor: t.rule, paddingBottom: Math.max(12, insets.bottom) }]}>
      <JlptButton label="Thi lại" onPress={onRetake} style={styles.retake} />
      <JlptButton solid label="Xem đáp án & giải thích" onPress={onReview} style={styles.review} />
    </View>
  );
}

/** Before submitting: what is still unanswered, so a mis-tap does not hand in an unfinished paper. */
export function SubmitSummary({ answered, total }: { answered: number; total: number }) {
  const missing = total - answered;
  return (
    <View style={styles.summary}>
      <Txt size={22} weight="800" color={missing > 0 ? 'bad' : 'good'}>
        {missing > 0 ? `Còn ${missing} câu chưa trả lời` : 'Đã trả lời tất cả'}
      </Txt>
      <Txt size={14} color="soft">Đã chọn {answered}/{total} câu. Sau khi nộp sẽ không sửa được.</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 16, paddingTop: 6 },
  heroCard: { backgroundColor: NAVY, borderRadius: 20, padding: 20, gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  score: { lineHeight: 62, fontVariant: ['tabular-nums'] },
  heroNote: { gap: 4 },
  scaleWrap: { justifyContent: 'center' },
  scale: { height: 8, borderRadius: 4, overflow: 'hidden' },
  tick: { position: 'absolute', top: -4, width: 3, height: 16, borderRadius: 2 },
  groups: { gap: 10 },
  caps: { letterSpacing: 1 },
  group: { gap: 10, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  groupName: { flex: 1, minWidth: 0 },
  numerals: { fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  retake: { flex: 1 },
  review: { flex: 2 },
  summary: { gap: 6, paddingVertical: 4 },
  webHero: { gap: 14, paddingVertical: 20, borderTopWidth: 1, borderBottomWidth: 1 },
  webGroup: { gap: 10, paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1 },
});
