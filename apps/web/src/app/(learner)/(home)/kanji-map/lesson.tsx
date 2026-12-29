import { Redirect } from 'expo-router';

// The step-by-step kanji course is web-only for now; the app keeps its own kanji map.
export default function KanjiLearnRoute() {
  return <Redirect href="/kanji-map" />;
}
