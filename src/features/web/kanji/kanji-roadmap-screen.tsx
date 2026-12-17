import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';

import { kanjiRoadmap } from '@/features/web/kanji/kanji-learning';
import KanjiRoadmapView from '@/features/web/kanji/kanji-roadmap-view';

export default function KanjiRoadmapScreen() {
  const { level } = useLocalSearchParams<{ level?: string }>();
  return (
    <>
      <Head><title>Hán tự | Lộ trình</title></Head>
      <KanjiRoadmapView levels={kanjiRoadmap} {...(level ? { initialLevelId: level } : {})} />
    </>
  );
}
