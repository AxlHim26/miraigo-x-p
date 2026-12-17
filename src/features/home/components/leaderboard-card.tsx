import { StyleSheet, Text, View } from 'react-native';

import type { StudyColors } from '@/constants/study-colors';
import { useLeaderboard } from '@/features/home/hooks/use-xp-summary';

const SHOWN = 5;

/** The week's best learners by experience, with the learner's own place even outside the top. */
export function LeaderboardCard({ colors }: { colors: StudyColors }) {
  const board = useLeaderboard().data;
  if (!board) return null;
  const top = board.entries.slice(0, SHOWN);
  const outside = board.me.rank !== null && !top.some((entry) => entry.you);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: `0px 5px 14px ${colors.shadow}` }]}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.title }]}>Bảng xếp hạng tuần</Text>
        <Text style={[styles.note, { color: colors.secondary }]}>XP trong tuần</Text>
      </View>
      {top.length === 0 ? (
        <Text style={[styles.empty, { color: colors.secondary }]}>Tuần này chưa có ai ghi điểm. Hãy ôn một vài từ để dẫn đầu.</Text>
      ) : top.map((entry) => (
        <Row key={entry.username} colors={colors} rank={entry.rank} name={entry.username} xp={entry.xp} you={entry.you} />
      ))}
      {outside && <Row colors={colors} rank={board.me.rank!} name="Bạn" xp={board.me.xp} you />}
      {board.me.rank === null && top.length > 0 && (
        <Text style={[styles.empty, { color: colors.secondary }]}>Bạn chưa có XP tuần này.</Text>
      )}
    </View>
  );
}

function Row({ colors, rank, name, xp, you }: { colors: StudyColors; rank: number; name: string; xp: number; you: boolean }) {
  return (
    <View accessible accessibilityLabel={`Hạng ${rank}, ${you ? 'bạn' : name}, ${xp} XP`}
      style={[styles.row, you && { backgroundColor: colors.iconFill }]}>
      <Text style={[styles.rank, { color: rank <= 3 ? colors.icon : colors.secondary }]}>{rank}</Text>
      <Text numberOfLines={1} style={[styles.name, { color: colors.title }, you && styles.you]}>{you && name !== 'Bạn' ? `${name} (bạn)` : name}</Text>
      <Text style={[styles.xp, { color: colors.text }]}>{`${xp} XP`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 13, gap: 6 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  title: { fontSize: 16, fontWeight: '800' },
  note: { fontSize: 12, fontWeight: '700' },
  empty: { fontSize: 13, paddingVertical: 4 },
  row: { minHeight: 40, borderRadius: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { width: 22, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  name: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '600' },
  you: { fontWeight: '800' },
  xp: { fontSize: 13, fontWeight: '700' },
});
