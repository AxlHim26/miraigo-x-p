import { findKanji } from '@/features/kanji/data/catalog';

/** Part-of-speech names of the language analyser. */
const posNames: Record<string, string> = {
  noun: 'Danh từ', pronoun: 'Đại từ', verb: 'Động từ', 'i-adjective': 'Tính từ đuôi い', 'na-adjective': 'Tính từ đuôi な',
  adverb: 'Phó từ', particle: 'Trợ từ', auxiliary: 'Trợ động từ', conjunction: 'Liên từ', adnominal: 'Liên thể từ',
  interjection: 'Thán từ', prefix: 'Tiền tố', suffix: 'Hậu tố', other: 'Khác',
};

export const posName = (pos: string) => posNames[pos] ?? pos;

/**
 * Sino-Vietnamese readings and meanings of the kanji of a word, from the kanji list of the app.
 * The list does not say which of several readings a word uses, so a reading for the whole word is given
 * only when every kanji has exactly one.
 */
export function sinoVietnamese(word: string) {
  const glyphs = [...word].filter((char) => /[㐀-鿿々]/.test(char));
  const kanji = glyphs.map((glyph, index) => {
    // 々 repeats the kanji before it.
    const row = findKanji(glyph === '々' ? glyphs[index - 1] : glyph)?.row;
    return { glyph, readings: row?.[6] ? row[6].split('、') : [], meaning: row?.[1] ?? '' };
  });
  const certain = kanji.length > 0 && kanji.every((item) => item.readings.length === 1);
  return {
    reading: certain ? kanji.map((item) => item.readings[0]).join(' ') : null,
    kanji: kanji.filter((item) => item.meaning).map((item) => ({ ...item, reading: item.readings.join(' / ') })),
  };
}
