import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { StudyActionButton, StudyPanel, StudyPills, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { describeVoiceError } from '@/features/practice/services/voice-errors';
import { ChannelCard, useVideoColors, VideoCard } from '@/features/youtube/components/video-cards';
import {
  filterNames, filters, forYou, levelNames, levels, longVideos, matchesFilter, parseVideoLink, searchVideos,
  shelfForLevel, trending, type Filter, type LibraryVideo, type Level,
} from '@/features/youtube/data/library';
import { useFollowedChannels } from '@/features/youtube/hooks/use-followed-channels';
import { useVideoLibrary } from '@/features/youtube/hooks/use-video-library';
import { useWatchProgress } from '@/features/youtube/hooks/use-watch-progress';
import { videoHref } from '@/features/youtube/utils/youtube';

// Vertical Shorts need a phone, so the browser shows only the library and explore tabs.
const tabs = Platform.OS === 'web' ? (['Thư viện', 'Khám phá'] as const) : (['Thư viện', 'Khám phá', 'Shorts'] as const);
const PAGE = 20;

type Library = ReturnType<typeof useVideoLibrary>;

/** Videos of the listed Japanese-learning channels. */
export function VideoLibraryScreen() {
  const router = useRouter();
  const library = useVideoLibrary();
  const [tab, setTab] = useState<'Thư viện' | 'Khám phá'>('Thư viện');
  return (
    <StudyScreen title="Kho video" hint="Luyện nghe và shadowing" largeTitle>
      <StudyPills options={tabs} current={tab}
        onSelect={(value) => (value === 'Shorts' ? router.push('/videos/shorts' as Href) : setTab(value))} />
      {library.pending && <ActivityIndicator />}
      {library.error && (
        <StudyPanel style={styles.column}>
          <StudyText>{describeVoiceError(library.error) ?? 'Không tải được danh sách video. Kiểm tra máy chủ AI rồi thử lại.'}</StudyText>
          <StudyActionButton label="Thử lại" onPress={library.retry} />
        </StudyPanel>
      )}
      {tab === 'Thư viện' ? <Shelves library={library} /> : <Explore library={library} />}
      {library.partial && <StudyActionButton secondary label="Một vài kênh chưa tải được. Thử lại" onPress={library.retry} />}
    </StudyScreen>
  );
}

function Shelves({ library }: { library: Library }) {
  const router = useRouter();
  const colors = useVideoColors();
  const { width } = useWindowDimensions();
  const { entries } = useWatchProgress();
  const followed = useFollowedChannels(library.channels.map((channel) => channel.id));
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const link = parseVideoLink(query);
  const searching = !!query.trim() && !link;
  const found = searching ? searchVideos(library.videos, query) : [];
  const videos = library.videos.filter((video) => matchesFilter(video, filter));
  const channels = library.channels.filter((channel) => matchesFilter(channel, filter));
  const cardWidth = Math.min(340, width * 0.76);
  const open = () => {
    if (link) router.push(videoHref(link) as Href);
  };
  const list = (section: string) => router.push(`/videos/list/${section}?filter=${filter}` as Href);

  return (
    <>
      <View style={[styles.search, { backgroundColor: colors.primary }]}>
        <Text style={styles.searchLabel}>Link YouTube hoặc từ khóa</Text>
        <TextInput value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} returnKeyType="go"
          onSubmitEditing={open} accessibilityLabel="Dán link YouTube hoặc tìm video"
          placeholder="Dán link YouTube hoặc tìm video…" placeholderTextColor="#6B7280" style={styles.input} />
        {!!link && (
          <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => [styles.open, pressed && styles.pressed]}>
            <Text style={[styles.openText, { color: colors.primary }]}>▶ Mở video</Text>
          </Pressable>
        )}
      </View>

      {searching ? (
        <>
          <StudyText heading>{found.length} kết quả</StudyText>
          {found.slice(0, PAGE).map((video) => <VideoCard key={video.videoId} video={video} />)}
          {!found.length && <StudyText>Không có video nào khớp trong các video mới nhất.</StudyText>}
        </>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {filters.map((item) => (
              <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === filter }} onPress={() => setFilter(item)}
                style={[styles.chip, { backgroundColor: item === filter ? colors.primary : colors.surface, borderColor: item === filter ? colors.primary : colors.border }]}>
                <Text style={[styles.chipText, { color: item === filter ? '#FFFFFF' : colors.text }]}>{filterNames[item]}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {channels.length > 0 && <Heading title="Playlist" action="Xem gần đây" onPress={() => router.push('/videos/history' as Href)} />}
          <FlatList
            horizontal
            data={channels}
            keyExtractor={(channel) => channel.id}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + 10}
            decelerationRate="fast"
            contentContainerStyle={styles.shelf}
            renderItem={({ item }) => {
              const own = longVideos(library.videos.filter((video) => video.channelId === item.id));
              const all = library.videos.filter((video) => video.channelId === item.id);
              return (
                <ChannelCard name={item.name} description={item.description} category={item.category} level={item.level}
                  count={all.length} cover={own[0]?.videoId} style={{ width: cardWidth }}
                  onPress={() => router.push(`/videos/channel/${item.id}` as Href)} />
              );
            }}
          />

          <Shelf title="Dành cho bạn" videos={forYou(videos, entries, followed)} width={cardWidth} onAll={() => list('for-you')} />
          <Shelf title="Đang thịnh hành" videos={trending(videos, now)} width={cardWidth} onAll={() => list('trending')} />
          {levels.map((level: Level) => (
            <Shelf key={level} title={levelNames[level]} videos={shelfForLevel(videos, level)} width={cardWidth} onAll={() => list(level)} />
          ))}
        </>
      )}
    </>
  );
}

function Shelf({ title, videos, width, onAll }: { title: string; videos: LibraryVideo[]; width: number; onAll: () => void }) {
  if (!videos.length) return null;
  return (
    <>
      <Heading title={title} action="Xem tất cả" onPress={onAll} />
      <FlatList
        horizontal
        data={videos}
        keyExtractor={(video) => video.videoId}
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + 10}
        decelerationRate="fast"
        initialNumToRender={3}
        contentContainerStyle={styles.shelf}
        renderItem={({ item }) => <VideoCard video={item} style={{ width }} />}
      />
    </>
  );
}

function Heading({ title, action, onPress }: { title: string; action: string; onPress: () => void }) {
  const colors = useVideoColors();
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.headingText, { color: colors.title }]}>{title}</Text>
      <Pressable accessibilityRole="link" accessibilityLabel={`${action}: ${title}`} onPress={onPress} style={styles.all}>
        <Text style={[styles.allText, { color: colors.icon }]}>{action} ›</Text>
      </Pressable>
    </View>
  );
}

/** Newest videos in two columns, filtered by level. */
function Explore({ library }: { library: Library }) {
  const options = ['Toàn bộ', ...levels.map((level) => levelNames[level])];
  const [choice, setChoice] = useState('Toàn bộ');
  const [limit, setLimit] = useState(PAGE);
  const level = levels.find((item) => levelNames[item] === choice);
  const videos = longVideos(library.videos, level);
  return (
    <>
      <StudyPills options={options} current={choice} onSelect={(value) => { setChoice(value); setLimit(PAGE); }} />
      <View style={styles.grid}>
        {videos.slice(0, limit).map((video) => <VideoCard key={video.videoId} video={video} compact style={styles.cell} />)}
      </View>
      {videos.length > limit && <StudyActionButton secondary label="Xem thêm video" onPress={() => setLimit((value) => value + PAGE)} />}
    </>
  );
}

const styles = StyleSheet.create({
  column: { flexDirection: 'column', alignItems: 'stretch' },
  search: { borderRadius: 18, padding: 14, gap: 8, backgroundColor: '#0F9F76' },
  searchLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  input: { minHeight: 46, borderRadius: 12, paddingHorizontal: 12, fontSize: 14, backgroundColor: '#FFFFFF', color: '#111827' },
  open: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 16, borderRadius: 11, justifyContent: 'center', backgroundColor: '#FFFFFF' },
  openText: { color: '#0F766E', fontWeight: '800' },
  chips: { gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '700' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  headingText: { flex: 1, fontSize: 18, fontWeight: '800' },
  all: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 4 },
  allText: { fontSize: 13, fontWeight: '800' },
  shelf: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  cell: { width: '48.5%' },
  pressed: { opacity: 0.75 },
});
