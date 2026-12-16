import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LearnerLoadState } from '@/components/ui/learner-detail';
import { Mascot } from '@/components/ui/mascot';
import { StudyActionButton, StudyPanel, StudyPills, StudyScreen, StudyText, useStudyColors } from '@/components/ui/study-screen';
import { VocabularyRow, vocabularyIcons } from '@/features/vocabulary/components/vocabulary-ui';
import { vocabularySessionHref } from '@/features/vocabulary/data/vocabulary-study';
import { useVocabularyProgress, useVocabularyWords, vocabularyLevels } from '@/features/vocabulary/hooks/use-vocabulary-data';

const sections = ['Tất cả', 'Theo chủ đề', 'Lịch ôn'] as const;

export function VocabularyReviewHub() {
  return (
    <StudyScreen title="Ôn tập" largeTitle back="/vocabulary">
      <ReviewHubContent />
    </StudyScreen>
  );
}

/** Today's review as one card that changes with the day: a count and a start button, or Mầm resting when nothing is due. */
function DueHero({ due, start, learn }: { due: number; start: () => void; learn: () => void }) {
  const colors = useStudyColors();
  const idle = due === 0;
  return (
    <StudyPanel style={[styles.hero, { backgroundColor: idle ? colors.sage : colors.peach }]}>
      <View style={styles.heroTop}>
        <View style={styles.heroCopy}>
          {idle ? (
            <>
              <Text style={[styles.heroTitle, { color: colors.title }]}>Hôm nay bạn ôn xong rồi</Text>
              <Text style={[styles.heroText, { color: colors.text }]}>Không có từ nào đến hạn. Học thêm vài từ mới hoặc nghỉ một chút nhé.</Text>
            </>
          ) : (
            <>
              <Text style={[styles.heroCount, { color: colors.title }]}>{due}</Text>
              <Text style={[styles.heroText, { color: colors.text }]}>từ đang chờ bạn ôn hôm nay</Text>
            </>
          )}
        </View>
        {idle && <Mascot pose="rest" size={84} />}
      </View>
      <StudyActionButton tone="ink" label={idle ? 'Học từ mới' : 'Ôn ngay'} onPress={idle ? learn : start} />
    </StudyPanel>
  );
}

function ReviewHubContent() {
  const router = useRouter();
  const [section, setSection] = useState<typeof sections[number]>('Tất cả');
  const { progress, stats } = useVocabularyProgress();
  const { courses } = useVocabularyWords(undefined, undefined, false);
  const level = vocabularyLevels.find((item) => courses.some((course) => course.level?.toUpperCase() === item));
  const due = stats.data?.dueForReview;
  const weak = progress.data?.filter((entry) => entry.repetitions === 0).length;
  const schedule = new Map<string, number>();
  for (const entry of progress.data ?? []) {
    const date = entry.nextReviewAt.slice(0, 10);
    if (date) schedule.set(date, (schedule.get(date) ?? 0) + 1);
  }

  return (
    <>
      <StudyPills options={sections} current={section} onSelect={setSection} />
      {section === 'Tất cả' && (
        <>
          {due === undefined
            ? <VocabularyRow title="Ôn tập hôm nay" subtitle="Dựa trên lịch nhắc" icon={vocabularyIcons.repeat}
              onPress={() => router.push(vocabularySessionHref('due'))} />
            : <DueHero due={due} start={() => router.push(vocabularySessionHref('due'))} learn={() => router.push('/vocabulary')} />}
          {level && <VocabularyRow title={`Ôn tập ${level}`} subtitle="Ôn các từ đã học" icon={vocabularyIcons.clock}
            onPress={() => router.push(vocabularySessionHref('known', level))} />}
          <VocabularyRow title="Từ yêu thích" icon={vocabularyIcons.star}
            onPress={() => router.push(vocabularySessionHref('favorites'))} />
          <VocabularyRow title="Từ chưa thuộc" subtitle={weak === undefined ? undefined : `${weak} từ`}
            icon={vocabularyIcons.warning} onPress={() => router.push(vocabularySessionHref('weak'))} />
        </>
      )}
      {section === 'Theo chủ đề' && courses.map((course) => (
        <VocabularyRow key={course.id} title={course.title} subtitle={`${course.totalWords} từ`} icon={vocabularyIcons.topic}
          onPress={() => router.push(vocabularySessionHref('known', course.level, course.id))} />
      ))}
      {section === 'Lịch ôn' && (
        <>
          <LearnerLoadState pending={progress.isFetching} error={progress.error} retry={() => void progress.refetch()} />
          {progress.isSuccess && !schedule.size && <StudyPanel><StudyText>Chưa có lịch ôn từ vựng.</StudyText></StudyPanel>}
          {Array.from(schedule.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(0, 12).map(([date, count]) => {
            const [year, month, day] = date.split('-');
            return <StudyPanel key={date}><StudyText heading>{day}/{month}/{year}</StudyText><StudyText>{count} từ được lên lịch</StudyText></StudyPanel>;
          })}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 14, padding: 18, borderRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroCopy: { flex: 1, minWidth: 0, gap: 4 },
  heroCount: { fontSize: 56, lineHeight: 60, fontWeight: '800', letterSpacing: -1 },
  heroTitle: { fontSize: 20, lineHeight: 26, fontWeight: '800' },
  heroText: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
