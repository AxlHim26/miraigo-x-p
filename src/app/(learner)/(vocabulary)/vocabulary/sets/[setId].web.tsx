import { useLocalSearchParams } from "expo-router";

import VocabularySetView from "@/features/web/vocabulary/vocabulary-set-view";

export default function VocabularySetRoute() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  return <VocabularySetView key={setId} setId={setId} />;
}
