import { Asset } from "expo-asset";

import { getMediaUrl } from "@/components/ui/learner-detail";
import type { CourseTree } from "@/features/web/courses/course-tree";

// Shown until the admin sets a thumbnail for the course.
const FALLBACK_COVER = Asset.fromModule(require("@/assets/images/listening-fuji.jpg") as number).uri;

/** The course's thumbnail from the admin, or the Mount Fuji picture. */
export const courseCover = (course: Pick<CourseTree, "thumbnailUrl">) => getMediaUrl(course.thumbnailUrl) ?? FALLBACK_COVER;
