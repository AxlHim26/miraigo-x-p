import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LearnerBack, LearnerLoadState } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerControl, LearnerHeading, LearnerPanel, useLearnerPalette } from '@/components/ui/learner-glass';
import { VocabularySetForm, VocabularyWordForm } from '@/features/vocabulary/components/vocabulary-set-forms';
import { MAX_IMPORT, parseWords, toCsv } from '@/features/vocabulary/data/csv';
import { exportCsv } from '@/features/vocabulary/services/export-csv';
import {
  createVocabularySet, createVocabularySetWord, getVocabularySetWords, listVocabularySets, setsKey,
  type VocabularySet,
} from '@/features/vocabulary/services/vocabulary-sets-service';

const MAX_FILE_BYTES = 300_000;
const titles = {
  add: 'Thêm từ vựng mới',
  create: 'Tạo bộ từ',
  import: 'Import từ',
  export: 'Export CSV',
} as const;
type Tool = keyof typeof titles;

const isTool = (value: string | undefined): value is Tool => !!value && Object.hasOwn(titles, value);

export function VocabularyTools() {
  const { action } = useLocalSearchParams<{ action?: string }>();
  const tool: Tool = isTool(action) ? action : 'create';
  return (
    <LearnerCanvas>
      <LearnerBack href="/vocabulary" label="Từ vựng" />
      <LearnerHeading title={titles[tool]} />
      {tool === 'create' ? <CreateSet /> : <WithSet key={tool} tool={tool} />}
    </LearnerCanvas>
  );
}

function CreateSet() {
  const router = useRouter();
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: createVocabularySet,
    onSuccess: async (set) => {
      await cache.invalidateQueries({ queryKey: setsKey });
      router.replace(`/vocabulary/deck/${set.id}?kind=set` as Href);
    },
  });
  return (
    <>
      <VocabularySetForm pending={create.isPending} onSubmit={(input) => create.mutate(input)}
        onCancel={() => router.dismissTo('/vocabulary')} />
      {create.isError && <ThemedText accessibilityLiveRegion="polite">Chưa tạo được bộ từ. Hãy thử lại.</ThemedText>}
    </>
  );
}

/** Tools that work on one of the learner's own sets. */
function WithSet({ tool }: { tool: Exclude<Tool, 'create'> }) {
  const router = useRouter();
  const query = useQuery({ queryKey: [...setsKey, 'list', false], queryFn: ({ signal }) => listVocabularySets(false, signal) });
  const [picked, setPicked] = useState<string>();
  const set = query.data?.find((item) => item.id === picked) ?? query.data?.[0];

  return (
    <>
      <LearnerLoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {query.data?.length === 0 && (
        <LearnerPanel>
          <ThemedText>Bạn chưa có bộ từ nào. Hãy tạo một bộ trước.</ThemedText>
          <LearnerControl label="Tạo bộ từ" tone="accent" onPress={() => router.replace('/vocabulary/tools?action=create' as Href)} />
        </LearnerPanel>
      )}
      {!!query.data?.length && (
        <>
          <ThemedText type="smallBold">Chọn bộ từ</ThemedText>
          <View style={styles.row}>
            {query.data.map((item) => (
              <LearnerControl key={item.id} label={`${item.title} (${item.wordCount})`} selected={item.id === set?.id}
                onPress={() => setPicked(item.id)} />
            ))}
          </View>
        </>
      )}
      {set && tool === 'add' && <AddWord key={set.id} set={set} />}
      {set && tool === 'import' && <ImportWords key={set.id} set={set} />}
      {set && tool === 'export' && <ExportWords key={set.id} set={set} />}
    </>
  );
}

function AddWord({ set }: { set: VocabularySet }) {
  const router = useRouter();
  const cache = useQueryClient();
  const [added, setAdded] = useState(0);
  const add = useMutation({
    mutationFn: (input: Parameters<typeof createVocabularySetWord>[1]) => createVocabularySetWord(set.id, input),
    onSuccess: async () => {
      setAdded((count) => count + 1);
      await cache.invalidateQueries({ queryKey: setsKey });
    },
  });
  return (
    <>
      {/* A new key empties the form after each saved word. */}
      <VocabularyWordForm key={added} pending={add.isPending} onSubmit={(input) => add.mutate(input)}
        onCancel={() => router.dismissTo('/vocabulary')} />
      {add.isError && <ThemedText accessibilityLiveRegion="polite">Chưa thêm được từ. Hãy thử lại.</ThemedText>}
      {added > 0 && (
        <LearnerPanel>
          <ThemedText accessibilityLiveRegion="polite">Đã thêm {added} từ vào “{set.title}”.</ThemedText>
          <LearnerControl label="Mở bộ từ" onPress={() => router.replace(`/vocabulary/deck/${set.id}?kind=set` as Href)} />
        </LearnerPanel>
      )}
    </>
  );
}

function ImportWords({ set }: { set: VocabularySet }) {
  const router = useRouter();
  const cache = useQueryClient();
  const palette = useLearnerPalette();
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  const parsed = parseWords(text);
  const running = done !== null;

  const choose = async () => {
    setMessage('');
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain'],
        copyToCacheDirectory: true,
      });
      const asset = selection.assets?.[0];
      if (!asset) return;
      const file = new File(asset.uri);
      if ((file.size ?? 0) > MAX_FILE_BYTES) setMessage('File quá lớn (tối đa 300 KB).');
      else setText(await file.text());
    } catch {
      setMessage('Không đọc được file này.');
    }
  };

  // The backend takes one word at a time.
  const run = async () => {
    const words = parsed.words;
    setMessage('');
    let saved = 0;
    try {
      for (const word of words) {
        if (!alive.current) break;
        setDone(saved);
        await createVocabularySetWord(set.id, word);
        saved += 1;
      }
      setText('');
      setMessage(`Đã nhập ${saved} từ vào “${set.title}”.`);
    } catch {
      // Keep only what is left, so that trying again does not add the same words twice.
      setText(toCsv(words.slice(saved)));
      setMessage(`Đã nhập ${saved}/${words.length} từ rồi gặp lỗi. Phần còn lại vẫn ở ô bên trên.`);
    } finally {
      setDone(null);
      await cache.invalidateQueries({ queryKey: setsKey });
    }
  };

  return (
    <LearnerPanel>
      <ThemedText type="small" themeColor="textSecondary">
        Mỗi dòng một từ: từ, cách đọc, nghĩa, câu ví dụ, nghĩa câu ví dụ (hai cột cuối có thể bỏ). Tối đa {MAX_IMPORT} từ.
      </ThemedText>
      <LearnerControl label="Chọn file CSV" disabled={running} onPress={() => void choose()} />
      <TextInput
        multiline
        editable={!running}
        value={text}
        onChangeText={(value) => { setText(value); setMessage(''); }}
        accessibilityLabel="Danh sách từ cần nhập"
        placeholder={'水,みず,nước\n猫,ねこ,con mèo'}
        placeholderTextColor={palette.dark ? '#8B8F99' : '#7A8294'}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: palette.text, borderColor: palette.border }]}
      />
      {parsed.errors.slice(0, 4).map((error) => <ThemedText key={error} type="small">{error}</ThemedText>)}
      <LearnerControl
        label={running ? `Đang nhập ${done}/${parsed.words.length}…` : `Nhập ${parsed.words.length} từ`}
        tone="accent"
        disabled={running || !parsed.words.length}
        onPress={() => void run()}
      />
      {!!message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}
      <LearnerControl label="Mở bộ từ" disabled={running} onPress={() => router.replace(`/vocabulary/deck/${set.id}?kind=set` as Href)} />
    </LearnerPanel>
  );
}

function ExportWords({ set }: { set: VocabularySet }) {
  const [message, setMessage] = useState('');
  const save = useMutation({
    mutationFn: async () => exportCsv(set.title, await getVocabularySetWords(set.id)),
    onSuccess: (outcome) => setMessage(outcome === 'saved' ? 'Đã lưu file CSV.' : ''),
    onError: () => setMessage('Chưa lưu được file. Hãy chọn thư mục khác.'),
  });
  return (
    <LearnerPanel>
      <ThemedText>Chọn thư mục để lưu {set.wordCount} từ của “{set.title}” thành file CSV.</ThemedText>
      <LearnerControl label="Chọn thư mục và lưu" tone="accent" disabled={!set.wordCount || save.isPending}
        onPress={() => { setMessage(''); save.mutate(); }} />
      {!!message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}
    </LearnerPanel>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 140, borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15, textAlignVertical: 'top' },
});
