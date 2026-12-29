import { useLocalSearchParams } from 'expo-router';

import CourseOutlinePage from '@/features/web/courses/course-outline-page';

/** A section opens the course syllabus at that chapter, with the section marked. */
export default function WebCourseSection() {
  const { courseId, chapterId, sectionType } = useLocalSearchParams<{ courseId: string; chapterId: string; sectionType: string }>();
  return <CourseOutlinePage courseId={courseId} chapterId={chapterId} sectionType={sectionType} />;
}
