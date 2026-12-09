import {
  createVocabularySet,
  createVocabularySetWord,
  getVocabularySetWords,
  listVocabularySets,
  type WordInput,
} from '@/features/vocabulary/services/vocabulary-sets-service';

export const savedWordsTitle = 'Từ lưu từ video';

/**
 * The meaning written on the flashcard. Vietnamese when the dictionary has it; otherwise the
 * Sino-Vietnamese reading (when certain) followed by the first English sense.
 */
export function cardMeaning(vietnamese: readonly string[], sino: string | null, english: readonly string[]) {
  const meaning = vietnamese.length
    ? vietnamese.join('; ')
    : [sino ? `Hán Việt: ${sino}` : '', english.join('; ')].filter(Boolean).join(' · ');
  return meaning.slice(0, 1000);
}

/** Adds the word to the learner's own set for video words, creating the set the first time. */
export async function saveWordFromVideo(word: WordInput): Promise<'saved' | 'duplicate'> {
  const own = await listVocabularySets(false);
  const set = own.find((item) => item.canEdit && item.title === savedWordsTitle)
    ?? await createVocabularySet({ title: savedWordsTitle, description: 'Từ đã tra khi xem video.', isCommunity: false });
  const words = await getVocabularySetWords(set.id);
  if (words.some((item) => item.japanese === word.japanese && item.reading === word.reading)) return 'duplicate';
  await createVocabularySetWord(set.id, word);
  return 'saved';
}
