import { StyleSheet, Text, View } from 'react-native';

import type { Category } from '@/features/youtube/data/library';

export const categoryColors: Record<Category, string> = {
  podcast: '#8B7CF6', daily: '#10B981', lesson: '#F59E0B', news: '#EF4444',
};

/** The channel list has no pictures, so a channel is shown by the first letter of its name. */
export function ChannelAvatar({ name, category, size = 40 }: { name: string; category: Category; size?: number }) {
  return (
    <View accessible={false} style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: categoryColors[category] }]}>
      <Text style={[styles.letter, { fontSize: size * 0.44 }]}>{[...name][0]?.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#FFFFFF', fontWeight: '800' },
});
