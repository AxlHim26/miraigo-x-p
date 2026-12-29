import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StudyIcon } from '@/components/ui/study-icon';
import { StudyPanel, StudyProgressBar, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { green, greenWash, lessonHref, Tag, trackIcons, useTrackColors } from '@/features/tracks/components/parts';
import { findLesson, findTrack, lessonsOf } from '@/features/tracks/data/catalog';
import {
  completedCount, isCompleted, isUnlocked, nextLessonIndex, practisedItems, progressKey, type TrackProgress,
} from '@/features/tracks/data/progress';
import type { Lesson, Track } from '@/features/tracks/data/types';
import { useTrackProgress } from '@/features/tracks/hooks/use-track-progress';

// The nodes wind left and right down the screen.
const sides = ['center', 'flex-end', 'center', 'flex-start'] as const;

export function TrackPath() {
  const { trackId } = useLocalSearchParams<{ trackId: string }>();
  const track = findTrack(trackId);
  return track ? <Path key={track.id} track={track} /> : (
    <StudyScreen title="Khóa học" back="/courses"><StudyPanel><StudyText>Không tìm thấy khóa học này.</StudyText></StudyPanel></StudyScreen>
  );
}

function Path({ track }: { track: Track }) {
  const router = useRouter();
  const colors = useTrackColors();
  const { progress, ready } = useTrackProgress();
  const lessons = lessonsOf(track);
  const nextIndex = nextLessonIndex(progress, track.id, lessons);
  const next = lessons[nextIndex];
  const done = completedCount(progress, track.id, lessons);
  const [picked, setPicked] = useState<string>();
  // Until the learner picks a unit, show the one with the next lesson.
  const unit = track.units.find((item) => item.id === picked) ?? findLesson(track, next.id)!.unit;

  return (
    <StudyScreen title="Lộ trình" back="/courses">
      <View style={styles.hero}>
        <Text style={styles.heroSmall}>{track.level} · JA-JP</Text>
        <Text accessibilityRole="header" style={styles.heroTitle}>{track.title}</Text>
        <Text style={styles.heroText}>{track.description}</Text>
        <View style={styles.tags}>{track.tags.map((tag) => <Text key={tag} style={styles.heroTag}>{tag}</Text>)}</View>
        <Pressable accessibilityRole="button" disabled={!ready} onPress={() => router.push(lessonHref(track.id, next.id))}
          style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
          <Text style={styles.startSmall}>{done === 0 ? 'BẮT ĐẦU' : done === lessons.length ? 'ÔN LẠI' : 'TIẾP TỤC'}</Text>
          <Text style={styles.startTitle}>▶ {next.title}</Text>
        </Pressable>
        <View style={styles.heroProgress}>
          <StudyProgressBar fraction={done / lessons.length} tone="onBlue" style={styles.flex} />
          <Text style={styles.heroSmall}>{done}/{lessons.length} bài học</Text>
        </View>
      </View>

      <Text style={[styles.label, { color: colors.secondary }]}>MÔ-ĐUN</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.units}>
        {track.units.map((item, index) => {
          const selected = item.id === unit.id;
          const count = completedCount(progress, track.id, item.lessons);
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.title} accessibilityState={{ selected }}
              onPress={() => setPicked(item.id)}
              style={[styles.unit, { borderColor: selected ? green : colors.border, backgroundColor: selected ? greenWash : colors.surface }]}>
              <View style={styles.unitTop}>
                <View style={[styles.unitNumber, { backgroundColor: selected ? green : colors.iconFill }]}>
                  <Text style={[styles.unitNumberText, { color: selected ? '#06281E' : colors.title }]}>{index + 1}</Text>
                </View>
                <Text numberOfLines={1} style={[styles.unitTitle, { color: colors.title }]}>{item.title}</Text>
              </View>
              <StudyProgressBar fraction={count / item.lessons.length} />
              <Text style={[styles.small, { color: colors.secondary }]}>{count}/{item.lessons.length}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={[styles.unitHeading, { color: colors.title }]}>{unit.title.toUpperCase()} — {unit.focus}</Text>
      <Text style={[styles.small, styles.centered, { color: colors.secondary }]}>{unit.lessons.length} bài luyện</Text>
      {unit.lessons.map((lesson) => {
        const index = lessons.indexOf(lesson);
        return (
          <Node key={lesson.id} track={track} lesson={lesson} progress={progress} side={sides[index % sides.length]}
            locked={!isUnlocked(progress, track.id, lessons, index)} current={index === nextIndex && done < lessons.length}
            onOpen={() => router.push(lessonHref(track.id, lesson.id))} />
        );
      })}
    </StudyScreen>
  );
}

function Node({ track, lesson, progress, side, locked, current, onOpen }: {
  track: Track; lesson: Lesson; progress: TrackProgress; side: typeof sides[number];
  locked: boolean; current: boolean; onOpen: () => void;
}) {
  const colors = useTrackColors();
  const completed = isCompleted(progress, track.id, lesson.id);
  const total = lesson.kind === 'test' ? 1 : lesson.items.length;
  const count = lesson.kind === 'test' ? Number(completed)
    : practisedItems(progress, progressKey(track.id, lesson.id), lesson.items.map((item) => item.id));
  const summary = lesson.kind === 'vocab' ? `${total} từ vựng` : lesson.kind === 'grammar' ? `${total} mẫu ngữ pháp` : 'Đạt 80% để qua';
  return (
    <View style={[styles.node, { alignSelf: side }]}>
      {current && <View style={styles.bubble}><Text style={styles.bubbleText}>BẮT ĐẦU</Text></View>}
      <Pressable accessibilityRole="button"
        accessibilityLabel={`${lesson.title}${completed ? ', đã hoàn thành' : locked ? ', đang khóa' : ''}`} onPress={onOpen}
        style={({ pressed }) => [styles.circle, {
          backgroundColor: locked ? colors.track : green, borderColor: current ? greenWash : 'transparent',
        }, pressed && styles.pressed]}>
        <StudyIcon name={completed ? trackIcons.done : locked ? trackIcons.lock : trackIcons[lesson.kind]}
          color={locked ? colors.secondary : '#06281E'} size={28} />
      </Pressable>
      <View style={[styles.nodeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.nodeTitle, { color: locked ? colors.secondary : colors.title }]}>{lesson.title}</Text>
        <Tag text={summary} highlight={!locked} />
        <View style={styles.nodeProgress}>
          <StudyProgressBar fraction={count / total} style={styles.flex} />
          <Text style={[styles.small, { color: colors.secondary }]}>{count}/{total}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpen}
          style={({ pressed }) => [styles.preview, { backgroundColor: colors.iconFill }, pressed && styles.pressed]}>
          <Text style={[styles.previewText, { color: colors.text }]}>{locked ? 'Xem trước' : 'Mở bài'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { borderRadius: 20, padding: 16, gap: 8, backgroundColor: '#0F9F76' },
  heroSmall: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  heroText: { color: '#FFFFFF', fontSize: 13, lineHeight: 19 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heroTag: { color: '#FFFFFF', backgroundColor: '#FFFFFF33', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  start: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 },
  startSmall: { color: '#0F9F76', fontSize: 10, fontWeight: '800' },
  startTitle: { color: '#12312A', fontSize: 15, fontWeight: '800' },
  heroProgress: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 12, fontWeight: '800' },
  units: { gap: 8 },
  unit: { width: 190, borderWidth: 1.5, borderRadius: 14, padding: 10, gap: 6 },
  unitTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unitNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  unitNumberText: { fontSize: 12, fontWeight: '800' },
  unitTitle: { flex: 1, fontSize: 13, fontWeight: '700' },
  unitHeading: { textAlign: 'center', fontSize: 13, fontWeight: '800', marginTop: 6 },
  centered: { textAlign: 'center' },
  small: { fontSize: 12, fontWeight: '500' },
  node: { width: '72%', alignItems: 'center', gap: 8, marginTop: 8 },
  bubble: { borderWidth: 1.5, borderColor: green, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 3 },
  bubbleText: { color: green, fontSize: 11, fontWeight: '800' },
  circle: { width: 68, height: 68, borderRadius: 34, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  nodeCard: { alignSelf: 'stretch', borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 12, gap: 8, alignItems: 'center' },
  nodeTitle: { fontSize: 14, fontWeight: '800' },
  nodeProgress: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8 },
  preview: { alignSelf: 'stretch', minHeight: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  previewText: { fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
