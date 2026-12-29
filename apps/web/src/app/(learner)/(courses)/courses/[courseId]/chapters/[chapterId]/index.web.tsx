import { useLocalSearchParams } from 'expo-router';

import CourseOutlinePage from '@/features/web/courses/course-outline-page';

/** A chapter opens the course syllabus at that chapter. */
export default function WebCourseChapter() {
  const { courseId, chapterId } = useLocalSearchParams<{ courseId: string; chapterId: string }>();
  return <CourseOutlinePage courseId={courseId} chapterId={chapterId} />;
}
