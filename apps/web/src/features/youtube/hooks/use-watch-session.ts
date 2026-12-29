import { useCallback, useEffect, useRef, useState } from 'react';

import { useWatchProgress } from '@/features/youtube/hooks/use-watch-progress';
import { resumePoint } from '@/features/youtube/utils/watch-progress';

const SAVE_EVERY_MS = 4000;

/**
 * Remembers how far this video has been watched, and offers to continue from there when it is opened again.
 */
export function useWatchSession({ videoId, channelId, title, playFrom }: {
  videoId: string;
  channelId?: string;
  /** Title from the channel's video list, when there is one. */
  title?: string;
  playFrom: (seconds: number) => void;
}) {
  const { entries, ready, save } = useWatchProgress();
  const stored = entries.find((entry) => entry.videoId === videoId);
  // Decided once, from what was stored when the video was opened: undefined until that has been read.
  const [offer, setOffer] = useState<number | null>();
  if (offer === undefined && ready) setOffer(resumePoint(stored));

  const seen = useRef<{ position: number; duration: number } | null>(null);
  const savedAt = useRef(0);
  const playerReady = useRef(false);
  const waiting = useRef<number | null>(null);
  const playerTitle = useRef('');
  // The newest values, for the functions below that must not change identity while the video plays.
  const latest = useRef({ videoId, channelId, title, stored, save });
  useEffect(() => {
    latest.current = { videoId, channelId, title, stored, save };
  });

  const flush = useCallback(() => {
    const now = seen.current;
    if (!now) return;
    const { videoId: id, channelId: channel, title: listed, stored: old, save: write } = latest.current;
    seen.current = null;
    savedAt.current = Date.now();
    write({
      videoId: id,
      channelId: channel ?? old?.channelId,
      title: (listed || playerTitle.current || old?.title || id).slice(0, 300),
      position: Math.min(now.position, now.duration),
      duration: now.duration,
      updatedAt: Date.now(),
    });
  }, []);
  useEffect(() => flush, [flush]);

  const track = useCallback((position: number, duration: number) => {
    if (!(duration > 0) || position < 1) return;
    seen.current = { position, duration };
    if (Date.now() - savedAt.current >= SAVE_EVERY_MS) flush();
  }, [flush]);

  const startAt = (seconds: number) => {
    setOffer(null);
    if (playerReady.current) playFrom(seconds);
    else waiting.current = seconds;
  };

  return {
    /** Where to offer to continue from; null when there is nothing to ask. */
    offer: offer ?? null,
    resume: () => { if (offer != null) startAt(offer); },
    restart: () => startAt(0),
    dismiss: () => setOffer(null),
    onPlayerReady: (name: string) => {
      playerReady.current = true;
      playerTitle.current = name;
      if (waiting.current !== null) playFrom(waiting.current);
      waiting.current = null;
    },
    track,
    flush,
  };
}
