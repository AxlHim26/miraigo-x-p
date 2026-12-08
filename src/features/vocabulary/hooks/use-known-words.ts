import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { useCallback } from 'react';
import { z } from 'zod';

import { env } from '@/core/config/env';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';

const server = env.apiBaseUrl.replace(/[^A-Za-z0-9]+/g, '-');
const schema = z.record(z.string(), z.array(z.string()));
type Known = z.infer<typeof schema>;
let writing: Promise<unknown> = Promise.resolve();

const parse = (raw: string): Known => {
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
};

/**
 * Words marked as memorised in word sets. The backend only schedules reviews for course words, so for sets
 * the marks are kept on this device.
 */
export function useKnownWords() {
  const user = useCurrentUser();
  const name = `known-words-v1-${server}-${user.data?.id ?? 'guest'}.json`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['vocabulary', 'known-words', name],
    enabled: !user.isPending,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async () => {
      const file = new File(Paths.document, name);
      return file.exists ? parse(await file.text()) : {};
    },
  });
  const ready = query.isSuccess;

  const toggle = useCallback((setId: string, wordId: string) => {
    // Writing before the stored marks have been read would erase them.
    if (!ready) return;
    const next = queryClient.setQueryData<Known>(['vocabulary', 'known-words', name], (old = {}) => {
      const words = old[setId] ?? [];
      return { ...old, [setId]: words.includes(wordId) ? words.filter((id) => id !== wordId) : [...words, wordId] };
    });
    writing = writing
      .then(async () => {
        const file = new File(Paths.document, name);
        if (!file.exists) file.create();
        await file.write(JSON.stringify(next));
      })
      .catch((error: unknown) => {
        if (__DEV__) console.warn('[vocabulary] could not save known words:', error);
      });
  }, [name, ready, queryClient]);

  return { of: (setId: string): readonly string[] => query.data?.[setId] ?? [], ready, toggle };
}
