import { Redirect, useLocalSearchParams } from 'expo-router';

/** Web has no separate detail page: open the detail popup on the lookup list instead. */
export default function KanjiCharacterRedirect() {
  const { glyph } = useLocalSearchParams<{ glyph: string }>();
  return <Redirect href={glyph ? { pathname: '/kanji/lookup', params: { glyph } } : '/kanji/lookup'} />;
}
