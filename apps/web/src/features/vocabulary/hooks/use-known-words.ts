import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { z } from 'zod';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { api } from '@/integrations/api/api-client';
import type { ApiEnvelope } from '@/shared/types/api';
import { deviceStorage } from '@/shared/utils/device-storage';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
const schema = z.record(z.string(), z.array(z.string()));
type Known = z.infer<typeof schema>;
type Mark = { set_id: string; word_id: string };
const writes = new Map<string, Promise<unknown>>();

/** Set words use their real composite key. Course-word SRS keeps its existing API. */
export function useKnownWords() {
  const user = useCurrentUser();
  const name = `known-words-v1-${server}-${user.data?.id ?? 'guest'}.json`;
  const queryClient = useQueryClient();
  const queryKey = ['vocabulary', 'known-words', name];
  const query = useQuery({
    queryKey, enabled: user.isSuccess, staleTime: 30_000, retry: false,
    queryFn: async (): Promise<Known> => {
      if (env.demoMode) {
        const raw = await deviceStorage.get(name);
        return raw ? schema.parse(JSON.parse(raw)) : {};
      }
      const response = await api.get<ApiEnvelope<Mark[]>>('/api/v1/me/word-marks');
      const marks: Known = {};
      response.data.forEach(mark => (marks[mark.set_id] ??= []).push(mark.word_id));
      return marks;
    },
  });
  const ready = query.isSuccess;
  const toggle = useCallback((setId: string, wordId: string) => {
    if (!ready) return;
    const key = ['vocabulary', 'known-words', name];
    const before = queryClient.getQueryData<Known>(key) ?? {};
    const known = !(before[setId] ?? []).includes(wordId);
    const next = { ...before, [setId]: known ? [...(before[setId] ?? []), wordId] : before[setId].filter(id => id !== wordId) };
    queryClient.setQueryData(key, next);
    const pending = writes.get(name) ?? Promise.resolve();
    const write = pending.catch(() => {}).then(async () => {
      if (env.demoMode) await deviceStorage.set(name, JSON.stringify(next));
      else await api.put('/api/v1/me/word-marks/' + encodeURIComponent(setId) + '/' + encodeURIComponent(wordId), { known });
    });
    writes.set(name, write);
    void write.catch(() => queryClient.invalidateQueries({ queryKey: key }));
  }, [name, ready, queryClient]);
  return { of: (setId: string): readonly string[] => query.data?.[setId] ?? [], ready, toggle };
}
