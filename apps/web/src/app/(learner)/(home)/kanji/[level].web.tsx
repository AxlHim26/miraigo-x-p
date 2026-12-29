import { Redirect, useLocalSearchParams } from 'expo-router';

import { kanjiLevels } from '@/features/kanji/data/catalog';
import KanjiBrowser from '@/features/web/kanji/kanji-browser';

export default function KanjiLevelRoute() {
  const params = useLocalSearchParams<{ level: string }>();
  const level = kanjiLevels.find((item) => item.toLowerCase() === params.level.toLowerCase());
  return level ? <KanjiBrowser key={level} level={level} /> : <Redirect href="/kanji-map" />;
}
