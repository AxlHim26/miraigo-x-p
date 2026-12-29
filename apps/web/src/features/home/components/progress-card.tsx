import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StudyIcon, type StudySymbol } from '@/components/ui/study-icon';
import type { StudyColors } from '@/constants/study-colors';
import { dailyExercises, homeSymbols } from '@/features/home/data/home-study';
import { useDailyStudy } from '@/features/home/hooks/use-daily-study';
import { studyWeek, useStudyTime } from '@/features/home/hooks/use-study-time';
import { useVocabularyProgress } from '@/features/vocabulary/hooks/use-vocabulary-data';

/** The learner's progress on the home screen: streak, today's goal, words and study time for the week. */
export function ProgressCard({ colors, study, onGoal }: {
  colors: StudyColors;
  study: ReturnType<typeof useDailyStudy>;
  onGoal: () => void;
}) {
  const router = useRouter();
  const { days } = useStudyTime();
  const { stats } = useVocabularyProgress();
  const [previous, setPrevious] = useState(false);
  const week = studyWeek(days, previous);
  const max = Math.max(60, ...week.map((day) => day.seconds));
  const minutes = Math.floor(week.reduce((sum, day) => sum + day.seconds, 0) / 60);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: `0px 5px 14px ${colors.shadow}` }]}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.title }]}>Tiến độ</Text>
        <Pressable accessibilityRole="link" accessibilityLabel="Xem chi tiết tiến độ" onPress={() => router.push('/progress')} style={styles.more}>
          <Text style={[styles.moreText, { color: colors.blue }]}>Chi tiết ›</Text>
        </Pressable>
      </View>

      <View style={styles.figures}>
        <Figure colors={colors} icon={homeSymbols.flame} value={study.available ? `${study.streak} ngày` : '—'} label="Học liên tiếp" />
        <Figure colors={colors} icon={homeSymbols.goal} label="Mục tiêu hôm nay" onPress={onGoal}
          value={study.available ? `${study.completed.length}/${dailyExercises.length} bài` : '—'} />
        <Figure colors={colors} icon={homeSymbols.vocabulary} value={stats.data ? `${stats.data.totalLearning} từ` : '—'}
          label="Đang học" onPress={() => router.push('/vocabulary/stats')} />
      </View>

      <View style={styles.heading}>
        <Text style={[styles.time, { color: colors.text }]}>{minutes} phút học</Text>
        <Pressable accessibilityRole="button" accessibilityHint="Đổi tuần hiển thị" onPress={() => setPrevious((value) => !value)}
          style={[styles.week, { backgroundColor: colors.iconFill }]}>
          <Text style={[styles.weekLabel, { color: colors.text }]}>{previous ? 'Tuần trước' : 'Tuần này'}</Text>
          <StudyIcon name={homeSymbols.down} color={colors.icon} size={12} />
        </Pressable>
      </View>
      <View style={styles.bars}>
        {week.map(({ label, seconds }) => (
          <View key={label} accessible accessibilityLabel={`${label}, ${Math.floor(seconds / 60)} phút học`} style={styles.day}>
            <View style={[styles.bar, {
              height: seconds > 0 ? Math.max(4, seconds / max * 47) : 2,
              backgroundColor: seconds > 0 ? colors.icon : colors.track,
              opacity: seconds > 0 ? 0.7 : 1,
            }]} />
            <Text style={[styles.dayLabel, { color: colors.secondary }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Figure({ colors, icon, value, label, onPress }: {
  colors: StudyColors; icon: StudySymbol; value: string; label: string; onPress?: () => void;
}) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${label}: ${value}`} disabled={!onPress}
      onPress={onPress} style={({ pressed }) => [styles.figure, { backgroundColor: colors.iconFill }, pressed && styles.pressed]}>
      <StudyIcon name={icon} color={colors.icon} size={22} />
      <Text numberOfLines={1} style={[styles.value, { color: colors.title }]}>{value}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color: colors.secondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 13, gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 16, fontWeight: '800' },
  more: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
  moreText: { fontSize: 13, fontWeight: '700' },
  figures: { flexDirection: 'row', gap: 8 },
  figure: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 14 },
  value: { fontSize: 16, fontWeight: '800' },
  label: { fontSize: 11 },
  time: { fontSize: 13, fontWeight: '700' },
  week: { minHeight: 29, borderRadius: 15, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 4 },
  weekLabel: { fontSize: 12, fontWeight: '600' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', minHeight: 66 },
  day: { flex: 1, gap: 6, alignItems: 'center' },
  bar: { width: 17, borderRadius: 5 },
  dayLabel: { fontSize: 11, fontWeight: '600' },
  pressed: { opacity: 0.68 },
});
