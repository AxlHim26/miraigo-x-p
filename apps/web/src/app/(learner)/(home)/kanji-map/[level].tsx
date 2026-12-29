import { Redirect, useLocalSearchParams } from 'expo-router';

export default function KanjiLevelAliasRoute() {
  const { level } = useLocalSearchParams<{ level: string }>();
  return <Redirect href={{ pathname: '/kanji/[level]', params: { level } }} />;
}
