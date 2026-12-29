import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { z } from 'zod';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { api } from '@/integrations/api/api-client';
import { randomId } from '@/integrations/api/learner-state';
import type { ApiEnvelope } from '@/shared/types/api';
import { deviceStorage } from '@/shared/utils/device-storage';

const server = Array.from(env.apiBaseUrl.replace(/\/$/, ''), (character) => character.codePointAt(0)!.toString(16)).join('.');
const recordedTime = z.record(z.iso.date(), z.number().nonnegative());
const writes = new Map<string, Promise<void>>();
const studyDaysSchema = z.array(z.object({ day: z.string(), skill: z.string(), seconds: z.coerce.number() }));
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';

type Skill = 'COURSE' | 'VOCABULARY' | 'GRAMMAR' | 'KANJI' | 'READING' | 'LISTENING' | 'SPEAKING' | 'AI';
function skillOf(pathname: string): Skill {
  if (pathname.startsWith('/courses')) return 'COURSE';
  if (pathname.startsWith('/vocabulary')) return 'VOCABULARY';
  if (pathname.startsWith('/grammar')) return 'GRAMMAR';
  if (pathname.startsWith('/kan')) return 'KANJI';
  if (/^\/practice\/(?:reading|jlpt)/.test(pathname)) return 'READING';
  if (pathname.startsWith('/practice/listening')) return 'LISTENING';
  if (/^\/practice\/(?:chat|ai-dialogue)/.test(pathname)) return 'AI';
  return 'SPEAKING';
}

/** Seconds studied per local day, from the server's study sessions (all devices). */
async function serverDays(): Promise<Record<string, number>> {
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/me/study-days?timeZone=${encodeURIComponent(timeZone())}`);
  const days: Record<string, number> = {};
  for (const row of studyDaysSchema.parse(response.data)) days[row.day] = (days[row.day] ?? 0) + row.seconds;
  return days;
}

function dayKey(day: Date) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

export function useStudyTime() {
  const userId = useCurrentUser().data?.id;
  const key = `miraigo.study-time.${server}.${userId}`;
  const query = useQuery({
    queryKey: ['home', 'study-time', key],
    enabled: userId !== undefined,
    staleTime: Infinity,
    queryFn: async () => {
      const raw = await deviceStorage.get(key);
      if (!env.demoMode) {
        try {
          // Days this device recorded before sessions reached the server still count when the server has none for them.
          const local = raw ? recordedTime.safeParse(JSON.parse(raw)) : null;
          return { ...(local?.success ? local.data : {}), ...(await serverDays()) };
        } catch {
          // Server unreachable: show what this device recorded.
        }
      }
      if (!raw) return env.demoMode
        ? Object.fromEntries(Array.from({ length: 7 }, (_, index) => {
          const date = new Date();
          date.setDate(date.getDate() - index);
          return [dayKey(date), [470, 890, 520, 1320, 680, 250, 410][index]];
        }))
        : {};
      try {
        const parsed = recordedTime.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : {};
      } catch {
        return {};
      }
    },
  });
  return { key, days: query.data, available: query.isSuccess };
}

export function useStudyTimeTracking(pathname: string) {
  const { key, available } = useStudyTime();
  const queryClient = useQueryClient();
  const tracking = /^\/(?:courses\/\d+\/lessons\/\d+|practice\/[^/]+|vocabulary(?:\/.*)?|grammar(?:\/.*)?|kana|kanji(?:\/.*)?)(?:\/|$)/.test(pathname);

  useEffect(() => {
    if (!available || !tracking) return;
    let startedAt = AppState.currentState === 'active' ? Date.now() : null;
    const session = { id: randomId(), startedAt: new Date().toISOString(), activeSeconds: 0, skill: skillOf(pathname) };
    let sending = Promise.resolve();
    function send(seconds: number) {
      if (env.demoMode || seconds <= 0) return;
      session.activeSeconds += seconds;
      const body = { startedAt: session.startedAt, endedAt: new Date().toISOString(), activeSeconds: Math.floor(session.activeSeconds), skill: session.skill };
      sending = sending.then(() => api.put(`/api/v1/me/study-sessions/${session.id}`, body)).then(() => undefined, () => undefined);
    }
    function record() {
      if (startedAt === null) return;
      const stop = Date.now();
      // Only count the time the app spent in the foreground on a study screen.
      const start = new Date(Math.max(startedAt, stop - 20_000));
      startedAt = stop;
      if (stop <= start.getTime()) return;
      send((stop - start.getTime()) / 1000);
      const day = dayKey(start);
      const midnight = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1).getTime();
      const cutoff = new Date(start);
      cutoff.setDate(start.getDate() - 20);
      const cutoffKey = dayKey(cutoff);
      const next = queryClient.setQueryData<Record<string, number>>(['home', 'study-time', key], (previous) => {
        const current = Object.fromEntries(Object.entries(previous ?? {}).filter(([date]) => date >= cutoffKey));
        current[day] = (current[day] ?? 0) + (Math.min(stop, midnight) - start.getTime()) / 1000;
        if (stop > midnight) {
          const today = dayKey(new Date(stop));
          current[today] = (current[today] ?? 0) + (stop - midnight) / 1000;
        }
        return current;
      });
      const write = (writes.get(key) ?? Promise.resolve()).catch(() => undefined)
        .then(() => deviceStorage.set(key, JSON.stringify(next)));
      writes.set(key, write);
      void write.catch(() => undefined).finally(() => { if (writes.get(key) === write) writes.delete(key); });
    }

    const interval = setInterval(record, 15_000);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') startedAt ??= Date.now();
      else {
        record();
        startedAt = null;
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
      record();
    };
  }, [available, key, pathname, queryClient, tracking]);
}

export function studyWeek(data: Record<string, number> | undefined, previous: boolean, today = new Date()) {
  const daysSinceMonday = (today.getDay() + 6) % 7;
  return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - daysSinceMonday - (previous ? 7 : 0) + index);
    return { label, seconds: data?.[dayKey(day)] ?? 0 };
  });
}
