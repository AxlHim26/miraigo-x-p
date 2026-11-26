import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StudyPanel, StudyProgressBar, useStudyColors } from '@/components/ui/study-screen';

/** A deck of words in a list: level, title, size and how much of it is memorised. */
export function SetCard({ badge, title, meta, description, known, total, onPress }: {
  badge: string;
  title: string;
  meta: string;
  description?: string;
  known: number;
  total: number;
  onPress: () => void;
}) {
  const colors = useStudyColors();
  const percent = total > 0 ? Math.min(100, Math.round(known / total * 100)) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${total} từ, đã thuộc ${percent}%`}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      <StudyPanel style={styles.card}>
        <View style={styles.top}>
          <View style={[styles.badge, { backgroundColor: colors.iconFill }]}>
            <Text style={[styles.badgeText, { color: colors.blue }]}>{badge}</Text>
          </View>
          <View style={styles.copy}>
            <Text numberOfLines={2} style={[styles.title, { color: colors.title }]}>{title}</Text>
            <Text style={[styles.small, { color: colors.secondary }]}>{meta}</Text>
          </View>
        </View>
        {!!description && <Text numberOfLines={2} style={[styles.small, { color: colors.secondary }]}>{description}</Text>}
        <StudyProgressBar fraction={percent / 100} />
        <View style={styles.bottom}>
          <Text style={[styles.small, { color: colors.secondary }]}>{known} đã thuộc · {percent}%</Text>
          <Text style={styles.study}>▶ Học</Text>
        </View>
      </StudyPanel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  badge: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 14, fontWeight: '800' },
  copy: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '800' },
  small: { fontSize: 12, fontWeight: '500' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  study: { color: '#10B981', fontSize: 13, fontWeight: '800', paddingVertical: 4, paddingHorizontal: 8 },
  pressed: { opacity: 0.72 },
});
