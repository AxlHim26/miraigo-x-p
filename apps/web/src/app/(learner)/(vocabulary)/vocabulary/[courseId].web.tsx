import { Redirect, useLocalSearchParams } from 'expo-router';

import { VocabularyCourseScreen } from '@/features/vocabulary/components/vocabulary-screens';

export default function VocabularyDetailRoute() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  if (/^\d+$/u.test(courseId)) return <VocabularyCourseScreen />;
  return <Redirect href={{ pathname: '/vocabulary/sets/[setId]', params: { setId: courseId } }} />;
}
