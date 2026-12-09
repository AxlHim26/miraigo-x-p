import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { getLeaderboard, getXpSummary, leaderboardKey, xpSummaryKey } from '@/features/home/services/xp-service';

/** Level, experience and today's tasks. Reloaded each time the screen comes back into view, so new XP shows at once. */
export function useXpSummary() {
  const summary = useQuery({ queryKey: xpSummaryKey, queryFn: ({ signal }) => getXpSummary(signal), retry: false });
  const { refetch } = summary;
  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));
  return summary;
}

/** This week's ranking; reloaded when the screen regains focus. */
export function useLeaderboard() {
  const board = useQuery({ queryKey: leaderboardKey, queryFn: ({ signal }) => getLeaderboard(signal), retry: false });
  const { refetch } = board;
  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));
  return board;
}
