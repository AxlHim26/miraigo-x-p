import { Directory } from 'expo-file-system';

import { csvFileName, toCsv } from '@/features/vocabulary/data/csv';
import type { WordInput } from '@/features/vocabulary/services/vocabulary-sets-service';

/** Saves the words as a CSV file in a folder the learner picks. Native only. */
export async function exportCsv(title: string, words: readonly WordInput[]): Promise<'saved' | 'cancelled'> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return 'cancelled';
  }
  const file = folder.createFile(csvFileName(title), 'text/csv');
  await file.write(toCsv(words));
  return 'saved';
}
