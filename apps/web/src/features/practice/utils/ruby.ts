/** JLPT question text carries furigana inline as 漢字《かんじ》. */
export type RubyPiece = { text: string; reading?: string };

const MARKUP = /([㐀-鿿々〆]+)《([^》]*)》/g;

/** The text without its readings; this is what the question says and what plain-text screens show. */
export function stripRuby(text: string): string {
  return text.replace(MARKUP, '$1');
}

/** Split into pieces: each annotated kanji run with its reading, and the text between them as single glyphs (Latin words and digits stay whole so they do not break mid-word). */
export function parseRuby(text: string): RubyPiece[] {
  const pieces: RubyPiece[] = [];
  const plain = (chunk: string) => {
    for (const part of chunk.match(/[A-Za-z0-9]+|\n|[\s\S]/gu) ?? []) pieces.push({ text: part });
  };
  let last = 0;
  for (const match of text.matchAll(MARKUP)) {
    plain(text.slice(last, match.index));
    pieces.push({ text: match[1], reading: match[2] });
    last = match.index + match[0].length;
  }
  plain(text.slice(last));
  return pieces;
}
