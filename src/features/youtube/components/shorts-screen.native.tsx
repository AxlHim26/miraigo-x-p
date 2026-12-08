import { Image } from 'expo-image';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { describeVoiceError } from '@/features/practice/services/voice-errors';
import { ChannelAvatar } from '@/features/youtube/components/channel-avatar';
import { Chip } from '@/features/youtube/components/controls';
import { YouTubePlayer, type YouTubePlayerHandle } from '@/features/youtube/components/youtube-player.native';
import { shortVideos, videoImage, type LibraryVideo } from '@/features/youtube/data/library';
import { channelBookmark } from '@/features/youtube/hooks/use-followed-channels';
import { useVideoLibrary } from '@/features/youtube/hooks/use-video-library';
import { useCaptions } from '@/features/youtube/hooks/use-youtube';
import { RAIL_WIDTH, shortsLayout } from '@/features/youtube/utils/shorts-layout';
import { activeLineIndex, videoHref } from '@/features/youtube/utils/youtube';
import { useDeviceBookmark } from '@/shared/hooks/use-device-bookmark';

const icons = {
  close: studySymbol('xmark', 'close'),
  search: studySymbol('magnifyingglass', 'search'),
  heart: studySymbol('heart', 'favorite_border'),
  heartFill: studySymbol('heart.fill', 'favorite'),
  captions: studySymbol('captions.bubble', 'closed_caption'),
  captionsOff: studySymbol('captions.bubble', 'closed_caption_disabled'),
  share: studySymbol('arrowshape.turn.up.right', 'share'),
  learn: studySymbol('graduationcap', 'school'),
};

type Layout = ReturnType<typeof shortsLayout>;

/** Short videos in a vertical feed: swipe to the next one; its captions follow underneath. */
export function ShortsScreen() {
  const router = useRouter();
  const library = useVideoLibrary();
  const shorts = shortVideos(library.videos);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState(0);
  const [captionsShown, setCaptionsShown] = useState(true);
  const layout = shortsLayout(size.width, size.height);
  const active = Math.min(position, Math.max(0, shorts.length - 1));
  const back = () => router.dismissTo('/videos' as Href);

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <Chip label="Đóng Shorts" icon={icons.close} onPress={back} />
        <Text accessibilityRole="header" style={styles.heading}>Shorts</Text>
        <Chip label="Tìm video" icon={icons.search} onPress={back} />
      </View>
      <View style={styles.feed} onLayout={(event) => setSize(event.nativeEvent.layout)}>
        {shorts.length > 0 && size.height > 0 ? (
          <FlatList
            data={shorts}
            keyExtractor={(video) => video.videoId}
            // One page per swipe, with the top of the next one showing.
            snapToInterval={layout.page}
            decelerationRate="fast"
            disableIntervalMomentum
            showsVerticalScrollIndicator={false}
            getItemLayout={(_data, index) => ({ length: layout.page, offset: layout.page * index, index })}
            initialNumToRender={2}
            windowSize={3}
            extraData={`${active}-${captionsShown}`}
            scrollEventThrottle={64}
            onScroll={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.y / layout.page);
              if (index !== position && index >= 0 && index < shorts.length) setPosition(index);
            }}
            renderItem={({ item, index }) => (
              <Page video={item} layout={layout} active={index === active} captionsShown={captionsShown}
                onToggleCaptions={() => setCaptionsShown((value) => !value)} />
            )}
          />
        ) : (
          <View style={styles.empty}>
            {library.pending ? <ActivityIndicator /> : <Text style={styles.message}>{library.error ? describeVoiceError(library.error) ?? 'Không tải được Shorts.' : 'Chưa có Shorts nào.'}</Text>}
            {library.error && <Chip label="Thử lại" text="Thử lại" onPress={library.retry} />}
          </View>
        )}
      </View>
    </View>
  );
}

/** One short. Only the page in view has a player; the others show its picture. */
function Page({ video, layout, active, captionsShown, onToggleCaptions }: {
  video: LibraryVideo; layout: Layout; active: boolean; captionsShown: boolean; onToggleCaptions: () => void;
}) {
  const router = useRouter();
  const saved = useDeviceBookmark(`short.${video.videoId}`);
  const followed = useDeviceBookmark(channelBookmark(video.channelId));
  const [progress, setProgress] = useState(0);
  const [time, setTime] = useState(0);
  const channel = () => router.push(`/videos/channel/${video.channelId}` as Href);
  const study = () => router.push(videoHref(video.videoId, video.channelId) as Href);

  return (
    <View style={[styles.page, { height: layout.page }]}>
      <View style={styles.row}>
        <View style={{ width: layout.videoWidth }}>
          <View style={[styles.video, { height: layout.videoHeight }]}>
            {active ? (
              <Player videoId={video.videoId} width={layout.videoWidth} height={layout.videoHeight}
                onTime={(seconds, duration) => {
                  setTime(seconds);
                  setProgress(duration > 0 ? Math.min(1, seconds / duration) : 0);
                }} />
            ) : <Image source={videoImage(video.videoId)} style={styles.picture} contentFit="cover" />}
          </View>
          <View style={styles.track}><View style={[styles.played, { width: `${active ? progress * 100 : 0}%` }]} /></View>
        </View>
        <View style={styles.rail}>
          <RailButton label={saved.saved ? 'Đã lưu' : 'Lưu'} icon={saved.saved ? icons.heartFill : icons.heart}
            tint={saved.saved ? '#F43F5E' : undefined} selected={saved.saved} disabled={!saved.enabled} onPress={saved.toggle} />
          <RailButton label="Phụ đề" icon={captionsShown ? icons.captions : icons.captionsOff} selected={captionsShown} onPress={onToggleCaptions} />
          <RailButton label="Chia sẻ" icon={icons.share}
            onPress={() => void Share.share({ message: `https://www.youtube.com/shorts/${video.videoId}` }).catch(() => undefined)} />
          <RailButton label="Học ngay" icon={icons.learn} tint="#10B981" onPress={study} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Mở kênh ${video.channelName}`} onPress={channel} style={styles.railAvatar}>
            <ChannelAvatar name={video.channelName} category={video.category} size={42} />
          </Pressable>
        </View>
      </View>

      <View style={styles.info}>
        <View style={styles.author}>
          <Pressable accessibilityRole="link" onPress={channel} style={styles.authorName}>
            <ChannelAvatar name={video.channelName} category={video.category} size={34} />
            <Text numberOfLines={1} style={styles.channel}>{video.channelName}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: followed.saved, disabled: !followed.enabled }}
            disabled={!followed.enabled} onPress={followed.toggle}
            style={({ pressed }) => [styles.follow, followed.saved && styles.following, pressed && styles.pressed]}>
            <Text style={[styles.followText, followed.saved && styles.followingText]}>{followed.saved ? 'Đang theo dõi' : 'Theo dõi'}</Text>
          </Pressable>
        </View>
        <Text numberOfLines={2} style={styles.title}>{video.title}</Text>
        {captionsShown && active && <Captions videoId={video.videoId} time={time} />}
      </View>
    </View>
  );
}

function Player({ videoId, width, height, onTime }: {
  videoId: string; width: number; height: number; onTime: (seconds: number, duration: number) => void;
}) {
  const player = useRef<YouTubePlayerHandle>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(useCallback(() => () => player.current?.pause(), []));
  if (failed) return <Text style={styles.hint}>Video này không phát được trong app.</Text>;
  return (
    <YouTubePlayer
      ref={player}
      videoId={videoId}
      controls={false}
      style={{ width, height, aspectRatio: undefined }}
      onReady={() => player.current?.playFrom(0)}
      onTime={(seconds, duration) => {
        onTime(seconds, duration);
        // Play it again when it ends, like the Shorts app does.
        if (duration > 0 && seconds >= duration - 0.15) player.current?.playFrom(0);
      }}
      onSegmentEnd={() => undefined}
      onPlayingChange={() => undefined}
      onError={() => setFailed(true)}
    />
  );
}

function Captions({ videoId, time }: { videoId: string; time: number }) {
  const captions = useCaptions(videoId);
  const lines = captions.data?.lines;
  const line = lines?.[activeLineIndex(lines, time)];
  if (captions.isPending) return <ActivityIndicator />;
  if (captions.isError) return <Text style={styles.hint}>Short này không có phụ đề tiếng Nhật.</Text>;
  if (!line) return null;
  return (
    <ScrollView nestedScrollEnabled style={styles.caption} contentContainerStyle={styles.captionContent}>
      <Text style={styles.line}>{line.text}</Text>
      {!!line.translation && <Text style={styles.translation}>{line.translation}</Text>}
    </ScrollView>
  );
}

function RailButton({ label, icon, tint, selected, disabled, onPress }: {
  label: string; icon: StudySymbol; tint?: string; selected?: boolean; disabled?: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.railButton, (pressed || disabled) && styles.pressed]}>
      <View style={styles.circle}><StudyIcon name={icon} color={tint ?? '#F9FAFB'} size={22} /></View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.railLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0F0F0F' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 6 },
  heading: { flex: 1, color: '#F9FAFB', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  feed: { flex: 1 },
  message: { color: '#F9FAFB', fontSize: 15, fontWeight: '700', textAlign: 'center', paddingHorizontal: 24 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  page: { paddingHorizontal: 8 },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 8 },
  video: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', justifyContent: 'center' },
  picture: { width: '100%', height: '100%' },
  track: { height: 3, backgroundColor: '#FFFFFF33' },
  played: { height: '100%', backgroundColor: '#FF0033' },
  rail: { width: RAIL_WIDTH, alignItems: 'center', gap: 10, paddingBottom: 4 },
  railButton: { width: RAIL_WIDTH, alignItems: 'center', gap: 3 },
  circle: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#272727', alignItems: 'center', justifyContent: 'center' },
  railLabel: { color: '#F9FAFB', fontSize: 11, fontWeight: '600' },
  railAvatar: { padding: 2 },
  info: { flex: 1, gap: 6, paddingTop: 8, overflow: 'hidden' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  authorName: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  channel: { flexShrink: 1, color: '#F9FAFB', fontSize: 14, fontWeight: '700' },
  follow: { minHeight: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', backgroundColor: '#F9FAFB' },
  following: { backgroundColor: '#272727' },
  followText: { color: '#0F0F0F', fontSize: 13, fontWeight: '800' },
  followingText: { color: '#F9FAFB' },
  title: { color: '#F9FAFB', fontSize: 14, fontWeight: '700', lineHeight: 20 },
  caption: { flex: 1, borderRadius: 12, backgroundColor: '#1F1F1F' },
  captionContent: { flexGrow: 1, justifyContent: 'center', padding: 10, gap: 4 },
  line: { color: '#FFFFFF', fontSize: 16, lineHeight: 24, fontWeight: '700' },
  translation: { color: '#D1D5DB', fontSize: 13 },
  hint: { color: '#9CA3AF', fontSize: 13, textAlign: 'center' },
  pressed: { opacity: 0.6 },
});
