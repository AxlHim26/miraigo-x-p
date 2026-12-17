/** Furigana as the AI writes it: 漢字(かんじ), with half- or full-width brackets. */
export const furiganaPattern = /([\p{Script=Han}々ヶヵ]+)[(（]([\p{Script=Hiragana}\p{Script=Katakana}ー]+)[)）]/gu;

export const stripFurigana = (text: string) => text.replace(furiganaPattern, "$1");

/** What the voice should say: the reading in place of 漢字(よみ), so it is neither read twice nor misread. */
export const speakableText = (text: string) => text.replace(furiganaPattern, "$2");

/** True while a 漢字( has been streamed but its closing bracket has not arrived yet. */
export const hasOpenFurigana = (text: string) => {
  const open = text.lastIndexOf("(") > text.lastIndexOf(")") || text.lastIndexOf("（") > text.lastIndexOf("）");
  return open;
};
