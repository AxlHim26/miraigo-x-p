import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { StudyPanel, StudyPills, StudyProgressBar, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { CourseLibraryContent } from '@/features/courses/components/course-library';
import { lessonHref, Tag, trackHref, useTrackColors } from '@/features/tracks/components/parts';
import { findLesson, findTrack, lessonsOf, tracks } from '@/features/tracks/data/catalog';
import { completedCount, type TrackProgress } from '@/features/tracks/data/progress';
import type { Track } from '@/features/tracks/data/types';
import { useTrackProgress } from '@/features/tracks/hooks/use-track-progress';
import { timeAgo } from '@/features/youtube/utils/watch-progress';
import { normalizeStudySearch } from '@/shared/utils/study-search';

const cover = require('@/assets/images/lesson-room-cover.jpg') as number;
const sections = ['Chủ đề', 'Đang học', 'Lịch sử', 'Video'] as const;
const levels = ['Tất cả', 'N5', 'N4', 'N3', 'N2', 'N1'] as const;

export function CourseHub() {
  const [section, setSection] = useState<typeof sections[number]>('Chủ đề');
  return (
    <StudyScreen title="Khóa học" hint="Giáo trình và lộ trình học theo chủ đề" largeTitle>
      <StudyPills options={sections} current={section} onSelect={setSection} />
      {section === 'Video' ? <CourseLibraryContent /> : section === 'Chủ đề' ? <Library />
        : section === 'Đang học' ? <InProgress /> : <History />}
    </StudyScreen>
  );
}

function Library() {
  const colors = useTrackColors();
  const { progress } = useTrackProgress();
  const [level, setLevel] = useState<typeof levels[number]>('Tất cả');
  const [search, setSearch] = useState('');
  const needle = normalizeStudySearch(search);
  const matches = tracks.filter((track) => (level === 'Tất cả' || track.level === level)
    && (!needle || [track.title, track.description, ...track.tags, ...track.units.map((unit) => `${unit.title} ${unit.focus}`)]
      .some((text) => normalizeStudySearch(text).includes(needle))));
  return (
    <>
      <StudyPills options={levels} current={level} onSelect={setLevel} />
      <TextInput value={search} onChangeText={setSearch} autoCapitalize="none" accessibilityLabel="Tìm khóa học"
        placeholder="Tìm khóa học theo tên hoặc nội dung…" placeholderTextColor={colors.secondary}
        style={[styles.search, { color: colors.title, backgroundColor: colors.surface, borderColor: colors.border }]} />
      <Text style={[styles.small, { color: colors.secondary }]}>{matches.length} khóa học trong thư viện</Text>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.title }]}>Chủ đề phổ biến</Text>
      {matches.map((track) => <TrackCard key={track.id} track={track} progress={progress} />)}
      {!matches.length && <StudyPanel><StudyText>Chưa có khóa học phù hợp. Khóa học video nằm ở mục “Video”.</StudyText></StudyPanel>}
    </>
  );
}

function InProgress() {
  const { progress, ready } = useTrackProgress();
  const started = tracks.filter((track) => lessonsOf(track).some((lesson) => progress[`${track.id}/${lesson.id}`]));
  return (
    <>
      {started.map((track) => <TrackCard key={track.id} track={track} progress={progress} />)}
      {ready && !started.length && <StudyPanel><StudyText>Bạn chưa học khóa nào.</StudyText></StudyPanel>}
    </>
  );
}

/** Lessons in the order they were last studied. */
function History() {
  const router = useRouter();
  const colors = useTrackColors();
  const { progress, ready } = useTrackProgress();
  const [now] = useState(() => Date.now());
  const studied = Object.entries(progress).flatMap(([key, value]) => {
    const [trackId, lessonId] = key.split('/');
    const track = findTrack(trackId);
    const found = track && findLesson(track, lessonId);
    return track && found ? [{ key, track, lesson: found.lesson, value }] : [];
  }).sort((a, b) => b.value.lastStudiedAt - a.value.lastStudiedAt);
  return (
    <>
      {studied.map(({ key, track, lesson, value }) => (
        <Pressable key={key} accessibilityRole="button" onPress={() => router.push(lessonHref(track.id, lesson.id))}
          style={({ pressed }) => pressed && styles.pressed}>
          <StudyPanel style={styles.history}>
            <Text style={[styles.title, { color: colors.title }]}>{lesson.title}</Text>
            <Text style={[styles.small, { color: colors.secondary }]}>{track.title}</Text>
            <View style={styles.row}>
              <Tag text={value.completedAt ? 'Đã hoàn thành' : 'Đang học'} highlight={!!value.completedAt} />
              <Text style={[styles.small, { color: colors.secondary }]}>{timeAgo(value.lastStudiedAt, Math.max(now, value.lastStudiedAt))}</Text>
            </View>
          </StudyPanel>
        </Pressable>
      ))}
      {ready && !studied.length && <StudyPanel><StudyText>Chưa có lịch sử học.</StudyText></StudyPanel>}
    </>
  );
}

function TrackCard({ track, progress }: { track: Track; progress: TrackProgress }) {
  const router = useRouter();
  const colors = useTrackColors();
  const lessons = lessonsOf(track);
  const done = completedCount(progress, track.id, lessons);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${track.title}, đã học ${done} trên ${lessons.length} bài`}
      onPress={() => router.push(trackHref(track.id))} style={({ pressed }) => pressed && styles.pressed}>
      <StudyPanel style={styles.card}>
        <Image source={cover} style={styles.cover} contentFit="cover" />
        <View style={styles.copy}>
          <Text numberOfLines={2} style={[styles.title, { color: colors.title }]}>{track.title}</Text>
          <View style={styles.row}>
            <Tag text={track.level} highlight />
            <Text style={[styles.small, { color: colors.secondary }]}>{lessons.length} bài luyện</Text>
          </View>
          <View style={styles.row}>{track.tags.map((tag) => <Tag key={tag} text={tag} />)}</View>
          {done > 0 && <StudyProgressBar fraction={done / lessons.length} />}
        </View>
      </StudyPanel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, fontSize: 15, minHeight: 47 },
  heading: { fontSize: 18, fontWeight: '800' },
  small: { fontSize: 12, fontWeight: '500' },
  title: { fontSize: 15, fontWeight: '800' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cover: { width: 92, aspectRatio: 16 / 11, borderRadius: 10 },
  copy: { flex: 1, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  history: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  pressed: { opacity: 0.72 },
});
