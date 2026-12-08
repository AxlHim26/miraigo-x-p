import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { LearnerLoadState } from '@/components/ui/learner-detail';
import {
  StudyActionButton, StudyIconButton, StudyPanel, StudyPills, StudyScreen, StudyText, useStudyColors,
} from '@/components/ui/study-screen';
import { VocabularyRow, vocabularyIcons } from '@/features/vocabulary/components/vocabulary-ui';
import { vocabularyFilters, vocabularySessionHref, wordsForFilter, wordsMatching, type VocabularyFilter } from '@/features/vocabulary/data/vocabulary-study';
import {
  useVocabularyFavorites, useVocabularyProgress, useVocabularyWords, vocabularyLevels, type VocabularyLevel,
} from '@/features/vocabulary/hooks/use-vocabulary-data';
import { parseRouteId } from '@/shared/utils/route-id';

const root = '/vocabulary';

export function VocabularySearch() {
  const colors = useStudyColors();
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(24);
  const result = useVocabularyWords(undefined, undefined, !!search.trim());
  const matches = wordsMatching(result.words, search);
  return (
    <>
      <TextInput value={search} onChangeText={(value) => { setSearch(value); setLimit(24); }} autoFocus autoCapitalize="none"
        accessibilityLabel="Tìm từ vựng" placeholder="Nhập từ, cách đọc hoặc nghĩa" placeholderTextColor={colors.secondary}
        style={[styles.search, { color: colors.title, backgroundColor: colors.surface, borderColor: colors.border }]} />
      {!!search.trim() && (
        <>
          <LearnerLoadState pending={result.pending} error={result.error} retry={result.retry} />
          <WordsList words={matches.slice(0, limit)} />
          {!matches.length && !result.pending && !result.error && <StudyPanel><StudyText>Không tìm thấy từ phù hợp.</StudyText></StudyPanel>}
          {matches.length > limit && <StudyActionButton label="Xem thêm kết quả" secondary onPress={() => setLimit((value) => value + 24)} />}
          {result.catalog.hasNextPage && <StudyActionButton secondary label="Tìm trong các chủ đề tiếp theo"
            disabled={result.catalog.isFetchingNextPage} onPress={() => void result.catalog.fetchNextPage()} />}
        </>
      )}
    </>
  );
}

export function VocabularyTopics() {
  const { level: requested, courseId: course, filter: requestedFilter } = useLocalSearchParams<{ level?: string; courseId?: string; filter?: string }>();
  const id = parseRouteId(course);
  const [level, setLevel] = useState<VocabularyLevel | 'all'>(vocabularyLevels.find((value) => value === requested) ?? 'all');
  const [levelsOpen, setLevelsOpen] = useState(false);
  const title = level === 'all' ? 'Từ vựng theo chủ đề' : `${level} · Từ vựng`;
  return (
    <StudyScreen title={title} largeTitle back={root}
      action={!id && <StudyIconButton icon={vocabularyIcons.options} label="Chọn cấp độ JLPT" selected={levelsOpen}
        onPress={() => setLevelsOpen((open) => !open)} />}>
      {levelsOpen && <StudyPills options={['Tất cả', ...vocabularyLevels]} current={level === 'all' ? 'Tất cả' : level}
        onSelect={(value) => setLevel(value === 'Tất cả' ? 'all' : value)} />}
      <TopicsContent key={`${id ?? 'all'}:${level}`} courseId={id ?? undefined} level={level}
        initialFilter={vocabularyFilters.find((value) => value === requestedFilter) ?? 'Tất cả'} />
    </StudyScreen>
  );
}

function TopicsContent({ courseId, level, initialFilter }: { courseId?: number; level: VocabularyLevel | 'all'; initialFilter: VocabularyFilter }) {
  const router = useRouter();
  const [filter, setFilter] = useState(initialFilter);
  const [limit, setLimit] = useState(28);
  const needsWords = !!courseId || filter !== 'Tất cả';
  const data = useVocabularyWords(level, courseId, needsWords);
  const { byId, progress } = useVocabularyProgress();
  const favorites = useVocabularyFavorites(data.words, filter === 'Yêu thích');
  const filtered = wordsForFilter(data.words, filter, byId, new Set(favorites.data));
  const courses = data.courses.filter((course) => level === 'all' || course.level?.toUpperCase() === level);
  const needsProgress = filter === 'Chưa học' || filter === 'Đã học';
  const pending = data.pending || (needsProgress && progress.isFetching) || (filter === 'Yêu thích' && favorites.isFetching);
  const filterUnavailable = (needsProgress && !progress.data) || (filter === 'Yêu thích' && !favorites.data);
  const error = data.error ?? (needsProgress ? progress.error : filter === 'Yêu thích' ? favorites.error : null);
  const courseTitle = data.courses.find((course) => course.id === courseId)?.title;
  const studyMode = {
    'Tất cả': 'flashcard', 'Chưa học': 'new', 'Đã học': 'known', 'Yêu thích': 'favorites',
  }[filter];

  return (
    <>
      <StudyPills options={vocabularyFilters} current={filter} onSelect={(value) => { setFilter(value); setLimit(28); }} />
      {!!courseTitle && <StudyText heading>{courseTitle}</StudyText>}
      <LearnerLoadState pending={pending} error={error} retry={() => {
        data.retry();
        if (progress.isError) void progress.refetch();
        if (favorites.isError) void favorites.refetch();
      }} />
      {courseId ? (
        <>
          {filtered.length > 0 && !filterUnavailable && <>
            <StudyActionButton tone="ink" label="Học chủ đề này"
              onPress={() => router.push(vocabularySessionHref(studyMode, level, courseId))} />
            <WordsList words={filtered.slice(0, limit)} />
            {filtered.length > limit && <StudyActionButton secondary label="Xem thêm từ" onPress={() => setLimit((value) => value + 28)} />}
          </>}
          {!pending && !error && !filtered.length && <StudyPanel><StudyText>Chưa có từ trong bộ lọc này.</StudyText></StudyPanel>}
        </>
      ) : (
        <View style={styles.rows}>
          {courses.map((course) => {
            const count = filter === 'Tất cả' ? course.totalWords : filtered.filter((word) => word.courseId === course.id).length;
            return (filter === 'Tất cả' || (count > 0 && !filterUnavailable)) && (
              <VocabularyRow key={course.id} title={course.title} subtitle={`${count} từ`} icon={vocabularyIcons.topic}
                onPress={() => router.push({ pathname: '/vocabulary/[courseId]', params: { courseId: course.id, level, filter } })} />
            );
          })}
          {!pending && !error && (filter === 'Tất cả' ? !courses.length : !filtered.length) &&
            <StudyPanel><StudyText>Chưa có chủ đề trong bộ lọc này.</StudyText></StudyPanel>}
        </View>
      )}
      {!courseId && data.catalog.hasNextPage && <StudyActionButton secondary label="Tải thêm chủ đề"
        disabled={data.catalog.isFetchingNextPage} onPress={() => void data.catalog.fetchNextPage()} />}
    </>
  );
}

function WordsList({ words }: { words: ReturnType<typeof useVocabularyWords>['words'] }) {
  const router = useRouter();
  return (
    <View style={styles.rows}>
      {words.map((word) => (
        <VocabularyRow key={word.id} title={word.term} subtitle={word.meaning} icon={vocabularyIcons.book}
          onPress={() => router.push({ pathname: '/vocabulary/word/[wordId]', params: { wordId: word.id, courseId: word.courseId } })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 7 },
  search: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, fontSize: 15, minHeight: 47 },
});
