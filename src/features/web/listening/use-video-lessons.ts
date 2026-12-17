import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { env } from "@/core/config/env";
import { videoLessons as sampleLessons, type VideoLesson } from "@/features/web/listening/listening-video-mock";
import { api } from "@/integrations/api/api-client";
import type { ApiEnvelope } from "@/shared/types/api";

// Video listening lessons are shared learning resources (skill LISTENING, key listening-video-N)
// that admins manage at /api/v1/admin/learning/resources.
const lessonContent = z.object({
  number: z.number().int().positive(),
  topic: z.string(),
  videoUrl: z.string(),
  lines: z.array(z.object({ at: z.number(), speaker: z.string(), text: z.string(), meaning: z.string() })),
  words: z.array(z.object({ term: z.string(), reading: z.string(), meaning: z.string() })),
  questions: z.array(z.object({ prompt: z.string(), options: z.array(z.string()), answer: z.number().int(), explanation: z.string() })),
});
const resource = z.object({ resource_key: z.string(), title: z.string(), level: z.string().nullish(), content: z.unknown() });

async function fetchLessons(): Promise<VideoLesson[]> {
  const response = await api.get<ApiEnvelope<unknown[]>>("/api/v1/me/resources?skill=LISTENING&limit=200");
  const lessons: VideoLesson[] = [];
  for (const row of response.data) {
    const item = resource.safeParse(row);
    if (!item.success || !item.data.resource_key.startsWith("listening-video-")) continue;
    const content = lessonContent.safeParse(item.data.content);
    if (!content.success) continue;
    const { number, ...rest } = content.data;
    lessons.push({ id: String(number), title: item.data.title, level: item.data.level ?? "N5", ...rest });
  }
  return lessons.sort((a, b) => Number(a.id) - Number(b.id));
}

/** Lessons from the server. Until the server has any (or in demo mode), the bundled samples. */
export function useVideoLessons() {
  const query = useQuery({
    queryKey: ["listening", "video-lessons"],
    queryFn: fetchLessons,
    enabled: !env.demoMode,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const lessons = query.data?.length ? query.data : sampleLessons;
  return { lessons, loading: query.isPending && !env.demoMode, sample: !query.data?.length };
}
