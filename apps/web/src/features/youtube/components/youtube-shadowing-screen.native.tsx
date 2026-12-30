import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerControl } from '@/components/ui/learner-glass';
import { studySymbol } from '@/components/ui/study-icon';
import { describeVoiceError } from '@/features/practice/services/voice-errors';
import { CaptionRow } from '@/features/youtube/components/caption-row';
import { Chip } from '@/features/youtube/components/controls';
import { PlaylistPanel } from '@/features/youtube/components/playlist-panel';
import { ResumeDialog } from '@/features/youtube/components/resume-dialog';
import { SubtitlePanel } from '@/features/youtube/components/subtitle-panel';
import { SubtitleStage } from '@/features/youtube/components/subtitle-stage';
import { WordSheet } from '@/features/youtube/components/word-sheet';
import { YouTubePlayer, type YouTubePlayerHandle } from '@/features/youtube/components/youtube-player';
import { useCaptionOffset } from '@/features/youtube/hooks/use-caption-offset';
import { useLineRecorder } from '@/features/youtube/hooks/use-line-recorder';
import { useWatchSession } from '@/features/youtube/hooks/use-watch-session';
import { useCaptions, useChannels, useChannelVideos } from '@/features/youtube/hooks/use-youtube';
import { formatOffset, OFFSET_STEP, offsetForSpeechAt, shiftLines } from '@/features/youtube/utils/caption-offset';
import { lineProgress } from '@/features/youtube/utils/highlight';
import { nextLoop, type LookupWord, type Loop } from '@/features/youtube/utils/subtitles';
import { activeLineIndex, isChannelId, isVideoId, videoHref } from '@/features/youtube/utils/youtube';
import type { CaptionLine } from '@/integrations/ai/ai-client';

const backIcon = studySymbol('chevron.left', 'chevron_left');
const LOOP_PAUSE_MS = 400;
/** From this window width the browser puts the subtitles beside the video, as YouTube does. */
const SIDE_BY_SIDE_WIDTH = 1024;

export function YouTubeShadowingScreen() {
  const { videoId, channelId } = useLocalSearchParams<{ videoId: string; channelId?: string }>();
  if (!videoId || !isVideoId(videoId)) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Mã video không hợp lệ.</ThemedText>
        <LearnerBack href="/practice" label="Luyện tập" />
      </ThemedView>
    );
  }
  const channel = channelId && isChannelId(channelId) ? channelId : undefined;
  return <Shadowing key={videoId} videoId={videoId} channelId={channel} />;
}

function Shadowing({ videoId, channelId }: { videoId: string; channelId?: string }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= SIDE_BY_SIDE_WIDTH;
  const captions = useCaptions(videoId);
  const channels = useChannels();
  const videos = useChannelVideos(channelId);
  const player = useRef<YouTubePlayerHandle>(null);
  const replay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recorder = useLineRecorder();
  const [active, setActive] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [selected, setSelected] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [furigana, setFurigana] = useState(true);
  const [pitch, setPitch] = useState(false);
  const [lookup, setLookup] = useState<{ word: LookupWord; line: CaptionLine } | null>(null);
  const [translation, setTranslation] = useState(true);
  const [subtitles, setSubtitles] = useState(true);
  const [loop, setLoop] = useState<Loop>(null);
  const [playerError, setPlayerError] = useState(false);
  const sync = useCaptionOffset(videoId, channelId);
  const [syncing, setSyncing] = useState(false);
  const clock = useRef(0);
  const rawLines = captions.data?.lines;
  // Every part of the screen reads times from here, so shifting the lines once keeps them all in step.
  const lines = useMemo(() => (rawLines ? shiftLines(rawLines, sync.offset) : undefined), [rawLines, sync.offset]);
  const translated = !!lines?.some((line) => line.translation);
  // The line shown large: the one being spoken, else the one last chosen, else the first.
  const current = active >= 0 ? active : Math.max(selected, 0);
  const playlist = videos.data;
  const watch = useWatchSession({
    videoId,
    channelId,
    title: playlist?.find((video) => video.videoId === videoId)?.title,
    playFrom: (seconds) => player.current?.playFrom(seconds),
  });
  const { track, flush } = watch;

  const stopRepeating = useCallback(() => {
    if (replay.current) clearTimeout(replay.current);
    replay.current = null;
  }, []);
  useEffect(() => stopRepeating, [stopRepeating]);
  useFocusEffect(useCallback(() => () => {
    stopRepeating();
    player.current?.pause();
    flush();
  }, [stopRepeating, flush]));

  const onTime = useCallback((time: number, duration: number) => {
    clock.current = time;
    track(time, duration);
    if (!lines) return;
    const index = activeLineIndex(lines, time);
    setActive(index);
    setProgress(index < 0 ? 0 : lineProgress(lines[index], time));
  }, [lines, track]);

  const playRange = (from: number, to: number) => {
    if (!lines?.[from] || !lines[to]) return;
    setActive(from);
    setProgress(0);
    player.current?.playSegment(lines[from].start, lines[to].end);
  };

  const onSegmentEnd = () => {
    setProgress(1);
    if (loop?.to != null) {
      const { from, to } = loop;
      stopRepeating();
      replay.current = setTimeout(() => playRange(from, to), LOOP_PAUSE_MS);
    }
  };

  // The video waits while the learner reads about a word.
  const lookUp = (tapped: LookupWord) => {
    stopRepeating();
    player.current?.pause();
    setSelected(current);
    // Kept with the word: the line on screen may change behind the sheet.
    if (lines?.[current]) setLookup({ word: tapped, line: lines[current] });
  };

  const nudge = (seconds: number) => {
    stopRepeating();
    sync.set(sync.offset + seconds);
  };

  // For videos with an intro: the learner taps as the first caption's words begin to be heard.
  const speechStartsHere = () => {
    if (!rawLines?.length) return;
    stopRepeating();
    sync.set(offsetForSpeechAt(clock.current, rawLines[0].start));
    setLoop(null);
    setActive(-1);
    setSelected(-1);
  };

  const toggleLoop = () => {
    stopRepeating();
    const next = nextLoop(loop, current);
    setLoop(next);
    if (next?.to != null) playRange(next.from, next.to);
    // Turning the repeat off lets the video run on instead of stopping at B.
    else if (!next) player.current?.pause();
  };

  const { start, stop, isRecording, busy } = recorder;
  const play = useCallback((index: number) => {
    const line = lines?.[index];
    if (!line || isRecording || busy) return;
    stopRepeating();
    // Choosing a line while waiting for B keeps A, so the next press of the button ends the range there.
    setLoop((value) => (value?.to != null ? null : value));
    setSelected(index);
    setActive(index);
    setProgress(0);
    player.current?.playSegment(line.start, line.end);
  }, [lines, isRecording, busy, stopRepeating]);

  const record = useCallback((index: number) => {
    const line = lines?.[index];
    if (!line) return;
    stopRepeating();
    setLoop(null);
    player.current?.pause();
    void start(index, line.text);
  }, [lines, start, stopRepeating]);

  const stopRecording = useCallback(() => void stop(), [stop]);

  const renderLine = (line: CaptionLine, index: number) => (
    <CaptionRow
      line={line}
      index={index}
      active={index === current}
      selected={index === selected}
      looped={!!loop && index >= loop.from && index <= (loop.to ?? loop.from)}
      showTranslation={translation}
      score={recorder.scores[index]}
      isRecording={index === selected && isRecording}
      busy={index === selected && busy}
      message={index === selected ? recorder.message : ''}
      onPlay={play}
      onRecord={record}
      onStop={stopRecording}
    />
  );

  return (
    <ThemedView style={[styles.screen, wide && styles.wide]}>
      <View style={wide && styles.main}>
        <YouTubePlayer
          ref={player}
          style={wide ? styles.widePlayer : undefined}
          videoId={videoId}
          onReady={watch.onPlayerReady}
          onTime={onTime}
          onSegmentEnd={onSegmentEnd}
          onPlayingChange={(value) => {
            setPlaying(value);
            if (!value) flush();
          }}
          onError={() => setPlayerError(true)}
        />
        {playerError && (
          <ThemedText style={styles.notice} accessibilityLiveRegion="polite">
            Video này không phát được trong app (chủ kênh có thể đã chặn nhúng).
          </ThemedText>
        )}
        {lines?.[current] && (
          <SubtitleStage
            key={current}
            line={lines[current]}
            progress={current === active ? progress : 0}
            showFurigana={furigana}
            showTranslation={translation}
            showAccent={pitch}
            translated={translated}
            onWord={lookUp}
          />
        )}
        <View style={styles.toolbar}>
          <Chip label="Về danh sách video" icon={backIcon} onPress={() => router.dismissTo('/videos' as Href)} />
          <Chip label="Hiện phụ đề" text="Phụ đề" selected={subtitles} onPress={() => setSubtitles((value) => !value)} />
          <Chip label="Hiện bản dịch" text="Bản dịch" selected={translation && translated} disabled={!translated} onPress={() => setTranslation((value) => !value)} />
          <Chip label="Hiện furigana" text="Furigana" selected={furigana} onPress={() => setFurigana((value) => !value)} />
          <Chip label="Hiện âm nhấn" text="Âm nhấn" selected={pitch} onPress={() => setPitch((value) => !value)} />
          <Chip label="Chỉnh phụ đề lệch giờ" text={sync.offset ? `Lệch giờ ${formatOffset(sync.offset)}` : 'Lệch giờ'}
            selected={syncing || sync.offset !== 0} disabled={!rawLines?.length} onPress={() => setSyncing((value) => !value)} />
        </View>
        {syncing && rawLines && (
          <View style={styles.sync}>
            <ThemedText type="small" themeColor="textSecondary">
              {sync.auto !== 0 && sync.offset === sync.auto
                ? `${sync.autoFrom === 'video' ? 'Phụ đề của video này đã được căn sẵn' : 'Phụ đề được căn theo các tập khác của kênh'} (${formatOffset(sync.auto)}). Nếu vẫn lệch, chỉnh thêm ở dưới.`
                : 'Phụ đề hiện sớm hơn tiếng (video có đoạn mở đầu)? Bấm nút đầu tiên đúng lúc nghe thấy câu đầu tiên được đọc.'}
            </ThemedText>
            <View style={styles.toolbar}>
              <Chip label="Lời thoại bắt đầu ở đây" text="Lời thoại bắt đầu ở đây" onPress={speechStartsHere} />
              <Chip label="Cho phụ đề hiện sớm hơn 0,5 giây" text="−0,5 s" onPress={() => nudge(-OFFSET_STEP)} />
              <Chip label="Cho phụ đề hiện trễ hơn 0,5 giây" text="+0,5 s" onPress={() => nudge(OFFSET_STEP)} />
              <Chip label={sync.auto !== 0 ? 'Quay về độ lệch căn sẵn' : 'Đặt lại độ lệch'} text={sync.auto !== 0 ? 'Căn sẵn' : 'Đặt lại'}
                disabled={sync.offset === sync.auto} onPress={() => sync.set(sync.auto)} />
              {sync.auto !== 0 && <Chip label="Tắt căn chỉnh" text="Về 0 s" disabled={sync.offset === 0} onPress={() => sync.set(0)} />}
            </View>
          </View>
        )}
      </View>
      <View style={wide ? { width: Math.min(480, Math.max(340, width * 0.26)) } : styles.side}>
        {captions.isPending && <ActivityIndicator style={styles.notice} />}
        {captions.isError && (
          <View style={styles.notice}>
            <ThemedText>{describeVoiceError(captions.error) ?? 'Không tải được phụ đề. Kiểm tra máy chủ AI rồi thử lại.'}</ThemedText>
            <LearnerControl label="Thử lại" onPress={() => void captions.refetch()} />
          </View>
        )}
        {lines && subtitles && (
          <SubtitlePanel
            lines={lines}
            follow={playing ? active : -1}
            loop={loop}
            notice={captions.data?.isAutoGenerated ? 'Phụ đề tự động của YouTube, có thể sai chữ.' : undefined}
            renderLine={renderLine}
            onPick={play}
            onLoop={toggleLoop}
            onClose={() => setSubtitles(false)}
          />
        )}
        {playlist && channelId ? (
          <PlaylistPanel
            channelName={channels.data?.find((channel) => channel.id === channelId)?.name ?? 'Kênh này'}
            videos={playlist}
            videoId={videoId}
            expanded={!subtitles}
            onToggle={() => setSubtitles((value) => !value)}
            onSelect={(next) => router.replace(videoHref(next, channelId) as Href)}
          />
        ) : !channelId && <LearnerBack href={'/videos' as Href} label="Chọn video khác" />}
      </View>
      {lookup && (
        <WordSheet word={lookup.word} example={lookup.line.text} translation={lookup.line.translation}
          onClose={() => setLookup(null)} />
      )}
      {watch.offer !== null && (
        <ResumeDialog position={watch.offer} onResume={watch.resume} onRestart={watch.restart} onClose={watch.dismiss} />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 8 },
  wide: { flexDirection: 'row', paddingTop: 16 },
  main: { flex: 1, minWidth: 0 },
  side: { flex: 1, minHeight: 0 },
  // Leaves room below for the large line and the buttons.
  widePlayer: { maxHeight: '66vh' as unknown as number },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  // Centred, so the first button stays clear of the edge handles some Android phones draw over the screen.
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
  notice: { padding: 16, gap: 8 },
  sync: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
});
