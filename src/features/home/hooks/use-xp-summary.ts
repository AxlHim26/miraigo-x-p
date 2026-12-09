import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { getXpSummary, xpSummaryKey } from '@/features/home/services/xp-service';

/** Level, experience and today's tasks. Reloaded each time the screen comes back into view, so new XP shows at once. */
export function useXpSummary() {
  const summary = useQuery({ queryKey: xpSummaryKey, queryFn: ({ signal }) => getXpSummary(signal), retry: false });
  const { refetch } = summary;
  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));
  return summary;
}
