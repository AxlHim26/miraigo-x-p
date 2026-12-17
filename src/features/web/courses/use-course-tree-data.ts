import { env } from '@/core/config/env';
import { useQuery } from '@tanstack/react-query';

import { getCourseTree, type Course } from '@/features/courses/services/course-service';
import { MOCK_COURSES } from '@/features/web/courses/course-mock';
import type { CourseTree } from '@/features/web/courses/course-tree';
import { parseSectionType } from '@/features/web/courses/course-tree-selectors';
import { ApiError } from '@/shared/utils/api-error';

const normalizeTree = (courses: Course[]): CourseTree[] => courses.map((course) => ({
  ...course,
  chapters: (course.chapters ?? []).map((chapter) => ({
    ...chapter,
    sections: (chapter.sections ?? []).flatMap((section) => {
      const type = parseSectionType(section.type);
      return type ? [{ ...section, type, lessons: section.lessons ?? [] }] : [];
    }),
  })),
}));

const MOCK_TREE = normalizeTree(MOCK_COURSES);

export function useCourseTreeData() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['courses', 'tree'],
    queryFn: getCourseTree,
    select: normalizeTree,
    retry: (attempt, cause) => attempt < 1 && !(cause instanceof ApiError && [401, 403].includes(cause.status)),
  });

  // TEMPORARY: show preview courses while the server has none (see course-mock.ts).
  const isMock = env.demoMode && !isLoading && !isError && (data?.length ?? 0) === 0;
  return {
    courses: isMock ? MOCK_TREE : (data ?? []),
    isMock,
    isLoading,
    isError,
    unauthorized: error instanceof ApiError && [401, 403].includes(error.status),
  };
}
