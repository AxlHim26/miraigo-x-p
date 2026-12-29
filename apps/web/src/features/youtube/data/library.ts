/** How the video library groups, ranks and searches the videos of the listed channels. */

export type Category = 'podcast' | 'daily' | 'lesson' | 'news';
export type Level = 'N5-N4' | 'N3-N2' | 'N2-N1';

export type LibraryVideo = {
  videoId: string;
  title: string;
  publishedAt: string;
  views: number | null;
  isShort: boolean;
  channelId: string;
  channelName: string;
  category: Category;
  level: Level;
};

export const categoryNames: Record<Category, string> = {
  podcast: 'Podcast', daily: 'Đời sống', lesson: 'Bài học', news: 'Tin tức',
};
export const levelNames: Record<Level, string> = { 'N5-N4': 'N5 – N4', 'N3-N2': 'N3 – N2', 'N2-N1': 'N2 – N1' };
export const levels = Object.keys(levelNames) as Level[];

export const filters = ['all', 'beginner', 'podcast', 'daily', 'lesson', 'news'] as const;
export type Filter = typeof filters[number];
export const filterNames: Record<Filter, string> = { all: 'Toàn bộ', beginner: 'Mới bắt đầu', ...categoryNames };

export const matchesFilter = (item: { category: Category; level: Level }, filter: Filter) =>
  filter === 'all' || (filter === 'beginner' ? item.level === 'N5-N4' : item.category === filter);

const newest = (a: LibraryVideo, b: LibraryVideo) => b.publishedAt.localeCompare(a.publishedAt);

/** Keeps the order but takes at most `perChannel` videos of each channel, so one busy channel cannot fill a shelf. */
function varied(videos: readonly LibraryVideo[], perChannel: number, limit: number): LibraryVideo[] {
  const taken = new Map<string, number>();
  return videos.filter((video) => {
    const count = taken.get(video.channelId) ?? 0;
    taken.set(video.channelId, count + 1);
    return count < perChannel;
  }).slice(0, limit);
}

const SHELF = 10;

/** Most views per day since publication, among each channel's recent uploads. */
export function trending(videos: readonly LibraryVideo[], now: number): LibraryVideo[] {
  const rate = (video: LibraryVideo) =>
    (video.views ?? 0) / Math.max(1, (now - Date.parse(video.publishedAt)) / 86_400_000 || 1);
  const ranked = videos.filter((video) => !video.isShort && video.views !== null).sort((a, b) => rate(b) - rate(a));
  return varied(ranked, 2, SHELF);
}

/** Videos not watched yet: followed channels first, then those watched most recently, then the newest of the rest. */
export function forYou(
  videos: readonly LibraryVideo[],
  watched: readonly { videoId: string; channelId?: string; updatedAt: number }[],
  followed: readonly string[] = [],
): LibraryVideo[] {
  const seen = new Set(watched.map((entry) => entry.videoId));
  const channels = [...watched].sort((a, b) => b.updatedAt - a.updatedAt).flatMap((entry) => entry.channelId ?? []);
  const order = [...new Set([...followed, ...channels])];
  const rank = (video: LibraryVideo) => {
    const index = order.indexOf(video.channelId);
    return index < 0 ? order.length : index;
  };
  const ranked = videos.filter((video) => !video.isShort && !seen.has(video.videoId))
    .sort((a, b) => rank(a) - rank(b) || newest(a, b));
  return varied(ranked, 3, SHELF);
}

/**
 * Takes the channels in turn, each from its newest video on: a channel posting every few minutes (news) would
 * otherwise bury all the others.
 */
function takingTurns(videos: readonly LibraryVideo[]): LibraryVideo[] {
  const queues = new Map<string, LibraryVideo[]>();
  for (const video of [...videos].sort(newest)) queues.set(video.channelId, [...(queues.get(video.channelId) ?? []), video]);
  const lists = [...queues.values()];
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, turn) => lists.flatMap((list) => list[turn] ?? [])).flat();
}

export const longVideos = (videos: readonly LibraryVideo[], level?: Level) =>
  takingTurns(videos.filter((video) => !video.isShort && (!level || video.level === level)));

/** A video nobody has seen is an announced broadcast that cannot be played yet. */
export const isPlayable = (video: { views: number | null }) => video.views !== 0;

export const shelfForLevel = (videos: readonly LibraryVideo[], level: Level) => varied(longVideos(videos, level), 3, SHELF);

/** Shorts from the teaching channels in turn; news Shorts come last, as they often have no captions. */
export function shortVideos(videos: readonly LibraryVideo[]): LibraryVideo[] {
  const shorts = videos.filter((video) => video.isShort);
  return [
    ...takingTurns(shorts.filter((video) => video.category !== 'news')),
    ...takingTurns(shorts.filter((video) => video.category === 'news')),
  ];
}

const simplify = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function searchVideos(videos: readonly LibraryVideo[], query: string): LibraryVideo[] {
  // Japanese voiced marks decompose too, so Japanese is compared as written.
  const needle = query.trim();
  const plain = simplify(needle);
  return !needle ? [] : videos.filter((video) => [video.title, video.channelName].some(
    (text) => text.toLowerCase().includes(needle.toLowerCase()) || (/^[\x00-\x7f]+$/.test(plain) && simplify(text).includes(plain)),
  )).sort(newest);
}

// Only addresses of YouTube itself: the id is later put into the player's page.
const LINK = /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/;

/** The video id of a pasted YouTube link (also inside a shared message), or null. */
export function parseVideoLink(text: string): string | null {
  for (const word of text.trim().split(/\s+/)) {
    const match = LINK.exec(word);
    if (match) return match[1];
  }
  return null;
}

export function formatViews(views: number | null): string {
  if (views === null) return '';
  if (views < 1000) return String(views);
  const [value, unit] = views < 999_950 ? [views / 1000, 'K'] : [views / 1_000_000, 'M'];
  return `${value.toFixed(1).replace(/\.0$/, '')}${unit}`;
}

export const videoImage = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
