import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Share, StyleSheet, Text, View } from 'react-native';

import { studySymbol } from '@/components/ui/study-icon';
import { Chip } from '@/features/youtube/components/controls';
import { YouTubePlayer, type YouTubePlayerHandle } from '@/features/youtube/components/youtube-player.native';
import { shortVideos, type LibraryVideo } from '@/features/youtube/data/library';
import { useVideoLibrary } from '@/features/youtube/hooks/use-video-library';
import { useCaptions } from '@/features/youtube/hooks/use-youtube';
import { activeLineIndex, videoHref } from '@/features/youtube/utils/youtube';
import { useDeviceBookmark } from '@/shared/hooks/use-device-bookmark';

const icons = {
  close: studySymbol('xmark', 'close'),
  previous: studySymbol('chevron.up', 'expand_less'),
  next: studySymbol('chevron.down', 'expand_more'),
  heart: studySymbol('heart', 'favorite_border'),
  heartFill: studySymbol('heart.fill', 'favorite'),
  share: studySymbol('square.and.arrow.up', 'share'),
  learn: studySymbol('graduationcap', 'school'),
};
const SWIPE = 40;

/** Short videos one at a time, with their Japanese captions underneath. */
export function ShortsScreen() {
  const router = useRouter();
  const library = useVideoLibrary();
  const shorts = shortVideos(library.videos);
  const [position, setPosition] = useState(0);
  const index = Math.min(position, Math.max(0, shorts.length - 1));
  const short = shorts[index];
  const go = (next: number) => setPosition(Math.max(0, Math.min(shorts.length - 1, next)));

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <Chip label="Đóng Shorts" icon={icons.close} onPress={() => router.dismissTo('/videos' as Href)} />
        <Text numberOfLines={1} style={styles.channel}>{short?.channelName ?? 'Shorts'}</Text>
        {short && <Text style={styles.count}>{index + 1}/{shorts.length}</Text>}
      </View>
      {short ? (
        <Short key={short.videoId} short={short}
          onPrevious={index > 0 ? () => go(index - 1) : undefined}
          onNext={index < shorts.length - 1 ? () => go(index + 1) : undefined} />
      ) : (
        <View style={styles.empty}>
          {library.pending ? <ActivityIndicator /> : <Text style={styles.channel}>Chưa có Shorts nào.</Text>}
          {library.error && <Chip label="Thử lại" text="Thử lại" onPress={library.retry} />}
        </View>
      )}
    </View>
  );
}

function Short({ short, onPrevious, onNext }: { short: LibraryVideo; onPrevious?: () => void; onNext?: () => void }) {
  const router = useRouter();
  const player = useRef<YouTubePlayerHandle>(null);
  const captions = useCaptions(short.videoId);
  const saved = useDeviceBookmark(`short.${short.videoId}`);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const lines = captions.data?.lines;
  const line = lines?.[activeLineIndex(lines, time)];

  useFocusEffect(useCallback(() => () => player.current?.pause(), []));

  // Swiping over the video belongs to YouTube's player, so the gesture works on the caption area below it.
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 12,
    onPanResponderRelease: (_event, gesture) => {
      if (gesture.dy < -SWIPE) onNext?.();
      else if (gesture.dy > SWIPE) onPrevious?.();
    },
  });

  return (
    <>
      <YouTubePlayer
        ref={player}
        videoId={short.videoId}
        style={styles.player}
        onReady={() => player.current?.playFrom(0)}
        onTime={(seconds, duration) => {
          setTime(seconds);
          // Play it again when it ends, like the Shorts app does.
          if (duration > 0 && seconds >= duration - 0.15) player.current?.playFrom(0);
        }}
        onSegmentEnd={() => undefined}
        onPlayingChange={() => undefined}
        onError={() => setFailed(true)}
      />
      <View {...swipe.panHandlers} style={styles.captions}>
        {failed ? <Text style={styles.hint}>Video này không phát được trong app.</Text>
          : captions.isPending ? <ActivityIndicator />
            : captions.isError ? <Text style={styles.hint}>Short này không có phụ đề tiếng Nhật.</Text>
              : (
                <>
                  <Text style={styles.line}>{line?.text ?? ' '}</Text>
                  {!!line?.translation && <Text style={styles.translation}>{line.translation}</Text>}
                </>
              )}
        <Text numberOfLines={2} style={styles.title}>{short.title}</Text>
      </View>
      <View style={styles.actions}>
        <Chip label="Short trước" icon={icons.previous} disabled={!onPrevious} onPress={() => onPrevious?.()} />
        <Chip label={saved.saved ? 'Bỏ lưu' : 'Lưu'} icon={saved.saved ? icons.heartFill : icons.heart}
          selected={saved.saved} disabled={!saved.enabled} onPress={saved.toggle} />
        <Chip label="Chia sẻ" icon={icons.share}
          onPress={() => void Share.share({ message: `https://www.youtube.com/shorts/${short.videoId}` }).catch(() => undefined)} />
        <Chip label="Học ngay" text="Học ngay" icon={icons.learn} selected
          onPress={() => router.push(videoHref(short.videoId, short.channelId) as Href)} />
        <Chip label="Short sau" icon={icons.next} disabled={!onNext} onPress={() => onNext?.()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B0D10' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 },
  channel: { flex: 1, color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  count: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', paddingRight: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  player: { flex: 1, aspectRatio: undefined },
  captions: { minHeight: 132, justifyContent: 'center', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8 },
  line: { color: '#FFFFFF', fontSize: 19, lineHeight: 28, fontWeight: '700', textAlign: 'center' },
  translation: { color: '#D1D5DB', fontSize: 14, textAlign: 'center' },
  hint: { color: '#D1D5DB', fontSize: 14, textAlign: 'center' },
  title: { color: '#9CA3AF', fontSize: 12, textAlign: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
});
