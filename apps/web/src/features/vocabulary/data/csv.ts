/** Reading and writing word lists as CSV: japanese, reading, meaning, example, exampleMeaning. */
import type { WordInput } from '@/features/vocabulary/services/vocabulary-sets-service';

export const MAX_IMPORT = 200;
const COLUMNS = ['japanese', 'reading', 'meaning', 'example', 'exampleMeaning'] as const;
// The backend's limits.
const LIMITS = [200, 200, 1000, 2000, 2000];
const HEADER = /^(japanese|term|word|từ|từ tiếng nhật)$/i;
// Spreadsheets run cells starting with these as formulas; an apostrophe makes them plain text.
const FORMULA = /^[=+\-@]/;

/** Splits delimited text into rows, honouring quoted cells that contain the delimiter, quotes or line breaks. */
function rows(text: string, delimiter: string): string[][] {
  const result: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false;
    } else if (char === '"' && cell === '') {
      quoted = true;
    } else if (char === delimiter) {
      result.at(-1)!.push(cell);
      cell = '';
    } else if (char === '\n') {
      result.at(-1)!.push(cell);
      cell = '';
      result.push([]);
    } else if (char !== '\r') {
      cell += char;
    }
  }
  result.at(-1)!.push(cell);
  return result;
}

export type ParsedWords = { words: WordInput[]; errors: string[] };

/** Accepts comma, semicolon or tab separated text, with or without a header row. */
export function parseWords(source: string): ParsedWords {
  const text = source.replace(/^﻿/, '');
  const firstLine = text.split('\n', 1)[0] ?? '';
  const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(',') ? ',' : firstLine.includes(';') ? ';' : ',';
  const words: WordInput[] = [];
  const errors: string[] = [];
  rows(text, delimiter).forEach((row, index) => {
    const cells = row.map((cell) => cell.trim().replace(/^'(?=[=+\-@])/, ''));
    if (cells.every((cell) => !cell)) return;
    if (index === 0 && HEADER.test(cells[0])) return;
    if (!cells[0] || !cells[1] || !cells[2]) {
      errors.push(`Dòng ${index + 1}: cần đủ từ, cách đọc và nghĩa.`);
      return;
    }
    if (LIMITS.some((limit, column) => (cells[column]?.length ?? 0) > limit)) {
      errors.push(`Dòng ${index + 1}: có ô quá dài.`);
      return;
    }
    words.push({
      japanese: cells[0], reading: cells[1], meaning: cells[2],
      ...(cells[3] ? { example: cells[3] } : {}), ...(cells[4] ? { exampleMeaning: cells[4] } : {}),
    });
  });
  if (words.length > MAX_IMPORT) {
    errors.push(`Mỗi lần nhập tối đa ${MAX_IMPORT} từ; phần sau bị bỏ qua.`);
    words.length = MAX_IMPORT;
  }
  return { words, errors };
}

const cell = (value: string) => {
  const safe = FORMULA.test(value) ? `'${value}` : value;
  return /[",\r\n;\t]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV with a header row; the byte-order mark makes spreadsheets read it as UTF-8. */
export const toCsv = (words: readonly WordInput[]) =>
  `﻿${[COLUMNS.join(','), ...words.map((word) => COLUMNS.map((column) => cell(word[column] ?? '')).join(','))].join('\r\n')}\r\n`;

/** A file name made from a set title. */
export const csvFileName = (title: string) =>
  `${title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'tu-vung'}.csv`;
