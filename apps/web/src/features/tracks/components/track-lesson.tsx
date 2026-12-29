import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { StudyIcon } from '@/components/ui/study-icon';
import { StudyIconButton, StudyPanel, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { Button, green, greenWash, lessonHref, practiceHref, trackHref, trackIcons, useTrackColors } from '@/features/tracks/components/parts';
import { findLesson, findTrack, lessonsOf } from '@/features/tracks/data/catalog';
import { TEST_PASS_PERCENT } from '@/features/tracks/data/practice';
import { isCompleted, isUnlocked, markCompleted, progressKey } from '@/features/tracks/data/progress';
import type { Item, Lesson, Track, Unit } from '@/features/tracks/data/types';
import { useTrackProgress } from '@/features/tracks/hooks/use-track-progress';
import { useStudySpeech } from '@/shared/hooks/use-study-speech';

const kinds = { vocab: 'TỪ VỰNG', grammar: 'NGỮ PHÁP', test: 'KIỂM TRA' } as const;

export function TrackLesson() {
  const { trackId, lessonId } = useLocalSearchParams<{ trackId: string; lessonId: string }>();
  const track = findTrack(trackId);
  const found = track && findLesson(track, lessonId);
  return track && found ? <LessonView key={found.lesson.id} track={track} {...found} /> : (
    <StudyScreen title="Bài học" back="/courses"><StudyPanel><StudyText>Không tìm thấy bài học này.</StudyText></StudyPanel></StudyScreen>
  );
}

function LessonView({ track, lesson, unit, index }: { track: Track; lesson: Lesson; unit: Unit; index: number }) {
  const router = useRouter();
  const colors = useTrackColors();
  const { progress, ready, update } = useTrackProgress();
  const lessons = lessonsOf(track);
  const completed = isCompleted(progress, track.id, lesson.id);
  const locked = ready && !isUnlocked(progress, track.id, lessons, index);
  const next = lessons[index + 1];
  const speech = useStudySpeech(lesson.items.flatMap((item) => [item.reading ? item.term : item.example, item.example]));

  const footer = (
    <View style={styles.footer}>
      {locked ? <Text style={[styles.locked, { color: colors.secondary }]}>Bài này đang khóa. Hoàn thành bài trước để học.</Text>
        : lesson.kind === 'test' ? (
          <Button label={completed ? 'Làm lại bài kiểm tra' : 'Làm bài kiểm tra'} onPress={() => router.push(practiceHref(track.id, lesson.id, 'test'))} />
        ) : (
          <>
            <Button outline label="Luyện tập" icon={trackIcons.test} onPress={() => router.push(practiceHref(track.id, lesson.id))} />
            {!completed ? (
              <Button label="Hoàn thành bài" icon={trackIcons.done} disabled={!ready}
                onPress={() => update((old) => markCompleted(old, progressKey(track.id, lesson.id), Date.now()))} />
            ) : (
              <Button label={next ? 'Bài tiếp theo' : 'Về lộ trình'} icon={trackIcons.next}
                onPress={() => (next ? router.replace(lessonHref(track.id, next.id)) : router.dismissTo(trackHref(track.id)))} />
            )}
          </>
        )}
    </View>
  );

  return (
    <StudyScreen title={track.title} back={trackHref(track.id)} footer={footer}>
      <View style={styles.head}>
        <Text style={styles.headSmall}>{kinds[lesson.kind]} · {index + 1}/{lessons.length}{completed ? ' · ĐÃ HOÀN THÀNH' : ''}</Text>
        <Text accessibilityRole="header" style={[styles.headTitle, { color: colors.title }]}>{lesson.title}</Text>
        <Text style={[styles.small, { color: colors.secondary }]}>{unit.title}</Text>
      </View>
      {lesson.kind === 'test' ? (
        <StudyPanel style={styles.column}>
          <StudyText heading>Kiểm tra cuối bài</StudyText>
          <StudyText>10 câu trộn từ vựng và ngữ pháp của bài. Đúng từ {TEST_PASS_PERCENT}% trở lên là hoàn thành.</StudyText>
        </StudyPanel>
      ) : (
        <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {lesson.items.map((item, position) => (
            <Entry key={item.id} item={item} first={position === 0}
              speaking={speech.playing ? speech.index : -1} position={position}
              onSpeak={(line) => void speech.play(line)} />
          ))}
        </View>
      )}
      {speech.failed && <StudyText>Thiết bị chưa phát được giọng tiếng Nhật.</StudyText>}
    </StudyScreen>
  );
}

function Entry({ item, first, position, speaking, onSpeak }: {
  item: Item; first: boolean; position: number; speaking: number; onSpeak: (line: number) => void;
}) {
  const colors = useTrackColors();
  return (
    <View style={[styles.entry, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}>
      <StudyIconButton size={38} icon={trackIcons.speaker} selected={speaking === position * 2}
        label={item.reading ? `Nghe ${item.term}` : `Nghe ví dụ của ${item.term}`} onPress={() => onSpeak(position * 2)} />
      <View style={styles.body}>
        <View style={styles.term}>
          <Text selectable style={[styles.word, { color: colors.title }]}>{item.term}</Text>
          {!!item.reading && item.reading !== item.term && <Text style={[styles.reading, { color: colors.secondary }]}>{item.reading}</Text>}
          {!!item.romaji && <Text style={[styles.small, { color: colors.secondary }]}>{item.romaji}</Text>}
        </View>
        <Text style={[styles.meaning, { color: colors.text }]}>{item.meaning}</Text>
        <View style={styles.example}>
          <Text selectable onPress={() => onSpeak(position * 2 + 1)} style={[styles.sentence, { color: colors.title }]}>{item.example}</Text>
          <Text style={[styles.small, { color: colors.secondary }]}>{item.exampleVi}</Text>
        </View>
        {!!item.note && (
          <View style={styles.note}>
            <StudyIcon name={trackIcons.bulb} color="#F59E0B" size={14} />
            <Text style={styles.noteText}>{item.note}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { borderRadius: 18, borderWidth: 1, borderColor: green, backgroundColor: greenWash, padding: 14, gap: 4 },
  headSmall: { color: green, fontSize: 11, fontWeight: '800' },
  headTitle: { fontSize: 22, fontWeight: '800' },
  small: { fontSize: 12, fontWeight: '500' },
  column: { flexDirection: 'column', alignItems: 'flex-start', gap: 6 },
  list: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10 },
  entry: { flexDirection: 'row', gap: 10, paddingVertical: 14 },
  body: { flex: 1, gap: 6 },
  term: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 8 },
  word: { fontSize: 20, fontWeight: '800' },
  reading: { fontSize: 14 },
  meaning: { fontSize: 14, fontWeight: '600' },
  example: { borderLeftWidth: 2, borderLeftColor: green, paddingLeft: 10, gap: 2 },
  sentence: { fontSize: 15, lineHeight: 22 },
  note: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  noteText: { flex: 1, color: '#F59E0B', fontSize: 12, lineHeight: 18 },
  footer: { flexDirection: 'row', gap: 10, padding: 12 },
  locked: { flex: 1, textAlign: 'center', fontSize: 13, paddingVertical: 8 },
});
