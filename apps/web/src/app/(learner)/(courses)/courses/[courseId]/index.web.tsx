import { useLocalSearchParams } from 'expo-router';

import CourseOutlinePage from '@/features/web/courses/course-outline-page';

export default function WebCourse() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  return <CourseOutlinePage courseId={courseId} />;
}
