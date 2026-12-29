import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { isVideoId } from '@/features/youtube/utils/youtube';

/**
 * The browser player, which YouTube's official IFrame Player API embeds directly in the page. The phone
 * app has the same component in `youtube-player.native.tsx`, which runs this API inside a WebView.
 */
export type YouTubePlayerHandle = {
  /** Play from `start` and pause automatically at `end` (seconds). */
  playSegment: (start: number, end: number) => void;
  /** Play on from `start` (seconds). Only works once `onReady` has been called. */
  playFrom: (start: number) => void;
  pause: () => void;
};

type Props = {
  ref?: Ref<YouTubePlayerHandle>;
  videoId: string;
  onReady: (title: string) => void;
  onTime: (seconds: number, duration: number) => void;
  onSegmentEnd: () => void;
  onPlayingChange: (playing: boolean) => void;
  onError: (code: number) => void;
  controls?: boolean;
  style?: StyleProp<ViewStyle>;
};

type Player = {
  destroy: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getVideoData?: () => { title?: string };
};

type PlayerEvent = { data: number };
type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: { onReady: () => void; onStateChange: (event: PlayerEvent) => void; onError: (event: PlayerEvent) => void };
    },
  ) => Player;
};

type YouTubeWindow = Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };

let apiReady: Promise<YouTubeApi> | null = null;

/** Loads the IFrame API once for the whole page. */
function loadApi() {
  apiReady ??= new Promise<YouTubeApi>((resolve, reject) => {
    const page = window as YouTubeWindow;
    if (page.YT?.Player) return resolve(page.YT);
    const previous = page.onYouTubeIframeAPIReady;
    page.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (page.YT) resolve(page.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      apiReady = null;
      reject(new Error('YouTube API'));
    };
    document.head.appendChild(script);
  });
  return apiReady;
}

const PLAYING = 1;
const ENDED = 0;

export function YouTubePlayer({ ref, videoId, onReady, onTime, onSegmentEnd, onPlayingChange, onError, style, controls = true }: Props) {
  const frame = useRef<HTMLElement | null>(null);
  const player = useRef<Player | null>(null);
  // `stopAt` ends a segment; `heldAt` ignores the moment right after a pause, when the player still
  // reports "playing" at a time that is already in the next line.
  const stopAt = useRef<number | null>(null);
  const heldAt = useRef<number | null>(null);
  // The callbacks change on every render of the screen, but the player is created only once per video.
  const callbacks = useRef({ onReady, onTime, onSegmentEnd, onPlayingChange, onError });
  useEffect(() => {
    callbacks.current = { onReady, onTime, onSegmentEnd, onPlayingChange, onError };
  });

  useImperativeHandle(ref, () => ({
    playSegment: (start, end) => {
      const current = player.current;
      if (!current) return;
      stopAt.current = end;
      heldAt.current = null;
      current.seekTo(start, true);
      current.playVideo();
    },
    playFrom: (start) => {
      const current = player.current;
      if (!current?.seekTo) return;
      stopAt.current = null;
      heldAt.current = null;
      current.seekTo(start, true);
      current.playVideo();
    },
    pause: () => {
      stopAt.current = null;
      player.current?.pauseVideo?.();
    },
  }), []);

  useEffect(() => {
    // Only a well-formed id is ever used.
    if (!isVideoId(videoId) || !frame.current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const target = document.createElement('div');
    frame.current.replaceChildren(target);

    loadApi()
      .then((YT) => {
        if (cancelled) return;
        player.current = new YT.Player(target, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { playsinline: 1, rel: 0, controls: controls ? 1 : 0, origin: window.location.origin },
          events: {
            onReady: () => {
              const data = player.current?.getVideoData?.();
              callbacks.current.onReady(data?.title ?? '');
            },
            onStateChange: (event) => {
              const current = player.current;
              // A finished video reports its full length, so that it is remembered as finished.
              if (event.data === ENDED && current) callbacks.current.onTime(current.getDuration(), current.getDuration());
              callbacks.current.onPlayingChange(event.data === PLAYING);
            },
            onError: (event) => callbacks.current.onError(event.data),
          },
        });
        timer = setInterval(() => {
          const current = player.current;
          if (!current?.getPlayerState || current.getPlayerState() !== PLAYING) return;
          const time = current.getCurrentTime();
          if (stopAt.current !== null && time >= stopAt.current) {
            stopAt.current = null;
            heldAt.current = time;
            current.pauseVideo();
            callbacks.current.onSegmentEnd();
            return;
          }
          if (heldAt.current !== null) {
            if (Math.abs(time - heldAt.current) < 0.5) return;
            heldAt.current = null;
          }
          callbacks.current.onTime(time, current.getDuration() || 0);
        }, 100);
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onError(-1);
      });

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      try {
        player.current?.destroy();
      } catch {
        // The frame may already be gone.
      }
      player.current = null;
      stopAt.current = null;
      heldAt.current = null;
    };
  }, [videoId, controls]);

  return (
    <View style={[styles.frame, style]}>
      <View
        ref={(node) => {
          frame.current = node as unknown as HTMLElement | null;
        }}
        style={styles.fill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // On a wide window the video would fill the whole screen and push the captions below the fold, so its
  // height stops at 56% of the window (the width follows the 16:9 shape and the player is centred).
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    maxWidth: 'calc(56vh * 16 / 9)' as unknown as number,
    alignSelf: 'center',
    backgroundColor: '#000',
  },
  fill: { flex: 1, backgroundColor: '#000' },
});
