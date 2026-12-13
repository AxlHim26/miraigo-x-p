import Stack from "@mui/material/Stack";

import VocabularyHero from "@/features/web/vocabulary/vocabulary-hero";
import VocabularyLibrary from "@/features/web/vocabulary/vocabulary-library";

export default function VocabularyOverview() {
  return (
    <Stack spacing={5}>
      <VocabularyHero />
      <VocabularyLibrary />
    </Stack>
  );
}
