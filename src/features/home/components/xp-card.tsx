import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { StudyColors } from '@/constants/study-colors';
import { useXpSummary } from '@/features/home/hooks/use-xp-summary';

const taskHref: Record<string, Href> = {
  REVIEW_WORDS: '/vocabulary',
  LEARN_WORDS: '/vocabulary',
  JLPT_ATTEMPT: '/practice',
};

/** The learner's level and the tasks of the day, each paying experience when finished. */
export function XpCard({ colors }: { colors: StudyColors }) {
  const router = useRouter();
  const xp = useXpSummary();
  const data = xp.data;
  if (!data) return null;
  const finished = data.tasks.filter((task) => task.done).length;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, boxShadow: `0px 5px 14px ${colors.shadow}` }]}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.title }]}>{`Cấp ${data.level}`}</Text>
        <Text style={[styles.xp, { color: colors.secondary }]}>{`${data.xpInLevel} / ${data.xpPerLevel} XP`}</Text>
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`Kinh nghiệm cấp ${data.level}`}
        accessibilityValue={{ min: 0, max: data.xpPerLevel, now: data.xpInLevel }} style={[styles.track, { backgroundColor: colors.track }]}>
        <View style={[styles.fill, { backgroundColor: colors.icon, width: `${Math.min(100, data.xpInLevel / data.xpPerLevel * 100)}%` }]} />
      </View>

      <View style={styles.heading}>
        <Text style={[styles.section, { color: colors.title }]}>Nhiệm vụ hôm nay</Text>
        <Text style={[styles.xp, { color: colors.secondary }]}>{`${finished}/${data.tasks.length} · +${data.earnedToday} XP`}</Text>
      </View>
      {data.tasks.map((task) => (
        <Pressable key={task.code} accessibilityRole="button" disabled={task.done}
          accessibilityLabel={`${task.title}, ${task.progress} trên ${task.target}${task.done ? ', đã xong' : ''}, thưởng ${task.rewardXp} XP`}
          onPress={() => router.navigate(taskHref[task.code] ?? '/')}
          style={({ pressed }) => [styles.task, { backgroundColor: colors.iconFill }, pressed && styles.pressed]}>
          <View style={[styles.check, { borderColor: colors.icon, backgroundColor: task.done ? colors.icon : 'transparent' }]}>
            {task.done && <Text style={styles.tick}>✓</Text>}
          </View>
          <View style={styles.taskBody}>
            <Text style={[styles.taskTitle, { color: colors.title }, task.done && styles.done]}>{task.title}</Text>
            <View style={[styles.small, { backgroundColor: colors.track }]}>
              <View style={[styles.fill, { backgroundColor: colors.icon, width: `${task.progress / task.target * 100}%` }]} />
            </View>
          </View>
          <Text style={[styles.reward, { color: colors.secondary }]}>{`${task.progress}/${task.target} · +${task.rewardXp}`}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 13, gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 18, fontWeight: '800' },
  section: { fontSize: 14, fontWeight: '800' },
  xp: { fontSize: 12, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  task: { minHeight: 52, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  taskBody: { flex: 1, minWidth: 0, gap: 6 },
  taskTitle: { fontSize: 14, fontWeight: '700' },
  done: { opacity: 0.6, textDecorationLine: 'line-through' },
  small: { height: 5, borderRadius: 3, overflow: 'hidden' },
  reward: { fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.68 },
});
