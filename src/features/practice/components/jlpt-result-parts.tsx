import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Hanko, InkButton, Rule, RuleRow, Txt } from '@/features/practice/components/jlpt-ui';
import { KANJI_NUMBERS, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import type { JlptAttemptResult, JlptAttemptSectionResult } from '@/features/practice/types/jlpt-schema';

const scoreGroupNames: Record<string, string> = {
  KNOWLEDGE: 'Kiến thức ngôn ngữ (từ vựng, ngữ pháp)',
  KNOWLEDGE_READING: 'Kiến thức ngôn ngữ và đọc hiểu',
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
};
const partNames: Record<string, string> = { KNOWLEDGE: 'từ vựng và ngữ pháp', READING: 'đọc hiểu', LISTENING: 'nghe hiểu' };

/** A hairline scale with the amount in ink and a vermilion tick where the pass mark (or floor) is. */
function Scale({ score, max, mark, ok }: { score: number; max: number; mark?: number; ok: boolean }) {
  const t = useJlptTheme();
  const share = max > 0 ? Math.min(1, score / max) : 0;
  const markShare = mark !== undefined && max > 0 ? Math.min(1, mark / max) : undefined;
  return (
    <View style={styles.scaleWrap}>
      <View style={[styles.scale, { backgroundColor: t.rule }]}>
        <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: ok ? t.ink : t.shu }} />
      </View>
      {markShare !== undefined && <View style={[styles.tick, { left: `${markShare * 100}%`, backgroundColor: t.shu }]} />}
    </View>
  );
}

/** The verdict as a seal, the score in very large serif numerals, and each scoring group set against its floor. */
export function ScoreHero({ result }: { result: JlptAttemptResult }) {
  const { totalScaledScore, maxScaledScore, passMark, scoreGroups, missingParts, passed } = result;
  const t = useJlptTheme();
  const correct = result.sections.reduce((sum, section) => sum + section.rawScore, 0);
  const total = result.sections.reduce((sum, section) => sum + section.rawMaxScore, 0);
  return (
    <View style={styles.hero}>
      <View style={styles.heroTop}>
        <View accessible accessibilityLabel={`${totalScaledScore}${maxScaledScore ? ` trên ${maxScaledScore}` : ''} điểm, ${passed ? 'đạt' : 'chưa đạt'}`}>
          <View style={styles.scoreRow}>
            <Txt serif size={96} weight="800" color={passed ? 'ink' : 'shu'} style={styles.score}>{totalScaledScore}</Txt>
            {maxScaledScore ? <Txt serif size={22} color="soft" weight="600">/{maxScaledScore}</Txt> : null}
          </View>
        </View>
        <Hanko text={passed ? '合格' : '不合格'} tone={passed ? 'matsu' : 'shu'} size={passed ? 76 : 84} />
      </View>
      {maxScaledScore ? <Scale score={totalScaledScore} max={maxScaledScore} mark={passMark} ok={passed} /> : null}
      <View style={styles.heroNote}>
        {passMark !== undefined && <Txt size={13} color="soft">Điểm đậu {passMark}/{maxScaledScore ?? '—'}, và không mục nào dưới mức sàn.</Txt>}
        <Txt size={13} color="soft">Đúng {correct}/{total} câu{total > 0 ? ` · ${Math.round((correct / total) * 100)}%` : ''}</Txt>
      </View>
      {!!scoreGroups?.length && (
        <View style={styles.groups}>
          <Rule strong />
          <Txt size={12} weight="700" color="soft" style={styles.caps}>ĐIỂM THEO TỪNG MỤC</Txt>
          {scoreGroups.map((group) => (
            <View key={group.code} style={[styles.group, { borderBottomColor: t.rule }]}>
              <View style={styles.groupHead}>
                <Txt serif size={17} weight="700" style={styles.groupName}>{scoreGroupNames[group.code] ?? group.code}</Txt>
                <Txt serif size={17} weight="700" style={styles.numerals}>{group.score}/{group.maxScore}</Txt>
              </View>
              <Scale score={group.score} max={group.maxScore} mark={group.minimum} ok={group.passed} />
              <Txt size={13} weight="700" color={group.passed ? 'matsu' : 'shu'}>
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

/** One section of the exam as a ruled line: its kanji numeral, how it went, and a way into its answers. */
export function SectionRow({ section, index, onPress }: { section: JlptAttemptSectionResult; index: number; onPress: () => void }) {
  const t = useJlptTheme();
  const wrong = section.questions.filter((question) => !question.correct).length;
  const share = section.rawMaxScore > 0 ? section.rawScore / section.rawMaxScore : 0;
  return (
    <RuleRow index={KANJI_NUMBERS[index] ?? String(index + 1)} title={section.title}
      meta={`Đúng ${section.rawScore}/${section.rawMaxScore} · sai hoặc bỏ qua ${wrong}`} onPress={onPress}
      accessibilityLabel={`${section.title}: đúng ${section.rawScore} trên ${section.rawMaxScore}. Xem đáp án`}
      right={<Txt size={13} weight="700" color="ai">Đáp án →</Txt>}>
      <View style={[styles.scale, { backgroundColor: t.rule, marginTop: 6 }]}>
        <View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: t.ink }} />
      </View>
    </RuleRow>
  );
}

/** Fixed at the bottom of the result: sit the exam again, or read through the answers. */
export function ResultActions({ onRetake, onReview }: { onRetake: () => void; onReview: () => void }) {
  const t = useJlptTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.actions, { backgroundColor: t.paper, borderTopColor: t.ink, paddingBottom: Math.max(12, insets.bottom) }]}>
      <InkButton label="Thi lại" onPress={onRetake} style={styles.retake} />
      <InkButton solid label="Xem đáp án & giải thích" onPress={onReview} style={styles.review} />
    </View>
  );
}

/** Before submitting: what is still unanswered, so a mis-tap does not hand in an unfinished paper. */
export function SubmitSummary({ answered, total }: { answered: number; total: number }) {
  const missing = total - answered;
  return (
    <View style={styles.summary}>
      <Txt serif size={26} weight="700" color={missing > 0 ? 'shu' : 'matsu'}>
        {missing > 0 ? `Còn ${missing} câu chưa trả lời` : 'Đã trả lời tất cả'}
      </Txt>
      <Txt size={14} color="soft">Đã chọn {answered}/{total} câu. Sau khi nộp sẽ không sửa được.</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 16, paddingTop: 6 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  score: { lineHeight: 104, fontVariant: ['tabular-nums'] },
  heroNote: { gap: 4 },
  scaleWrap: { justifyContent: 'center' },
  scale: { height: 6, borderRadius: 1, overflow: 'hidden' },
  tick: { position: 'absolute', top: -5, width: 2, height: 16 },
  groups: { gap: 12, paddingTop: 8 },
  caps: { letterSpacing: 1.6 },
  group: { gap: 8, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  groupHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  groupName: { flex: 1, minWidth: 0 },
  numerals: { fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 2 },
  retake: { flex: 1 },
  review: { flex: 2 },
  summary: { gap: 6, paddingVertical: 4 },
});
