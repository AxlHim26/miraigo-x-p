import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View, type ScrollView } from 'react-native';

import { LearnerLoadState } from '@/components/ui/learner-detail';
import { StudyIcon, studySymbol } from '@/components/ui/study-icon';
import { StudyActionButton, StudyIconButton, StudyPanel, StudyScreen, StudyText, useStudyColors } from '@/components/ui/study-screen';
import { VocabularyQuiz } from '@/features/vocabulary/components/vocabulary-quiz';
import { vocabularyIcons } from '@/features/vocabulary/components/vocabulary-ui';
import { pageSlots, shuffledOrder, type DeckWord } from '@/features/vocabulary/data/deck';
import { useKnownWords } from '@/features/vocabulary/hooks/use-known-words';
import { useVocabularyProgress } from '@/features/vocabulary/hooks/use-vocabulary-data';
import { exportCsv } from '@/features/vocabulary/services/export-csv';
import {
  dueVocabularyKey, getVocabularyCourse, submitVocabularyReview, vocabularyProgressKey,
} from '@/features/vocabulary/services/vocabulary-service';
import { copyVocabularySet, getVocabularySet, getVocabularySetWords, setsKey } from '@/features/vocabulary/services/vocabulary-sets-service';
import { useStudySpeech } from '@/shared/hooks/use-study-speech';
import { parseRouteId } from '@/shared/utils/route-id';

const root = '/vocabulary' as const;
const LIST_PAGE = 30;
const icons = {
  shuffle: studySymbol('shuffle', 'shuffle'),
  up: studySymbol('chevron.up', 'expand_less'),
  down: studySymbol('chevron.down', 'expand_more'),
  previous: studySymbol('chevron.left', 'chevron_left'),
  next: studySymbol('chevron.right', 'chevron_right'),
};

type Action = { label: string; onPress: () => void; disabled?: boolean };

/** One deck of words as flashcards: a course provided with the app, or a learner's word set. */
export function DeckScreen() {
  const { deckId, kind, mode } = useLocalSearchParams<{ deckId: string; kind?: string; mode?: string }>();
  return kind === 'course'
    ? <CourseDeck key={`c${deckId}`} id={parseRouteId(deckId)} quiz={mode === 'quiz'} />
    : <SetDeck key={`s${deckId}`} id={deckId} quiz={mode === 'quiz'} />;
}

function Loading({ pending, error, retry, missing }: { pending: boolean; error: unknown; retry: () => void; missing?: boolean }) {
  return (
    <StudyScreen title="Bộ từ" back={root}>
      <LearnerLoadState pending={pending} error={error} retry={retry} missing={missing} />
    </StudyScreen>
  );
}

function CourseDeck({ id, quiz }: { id: number | null; quiz: boolean }) {
  const cache = useQueryClient();
  const course = useQuery({
    queryKey: ['vocabulary', 'course', id],
    queryFn: ({ signal }) => getVocabularyCourse(id!, signal),
    enabled: id !== null,
  });
  const { progress } = useVocabularyProgress();
  const known = new Set(progress.data?.filter((entry) => entry.repetitions > 0).map((entry) => String(entry.vocabId)));
  // Marking a course word counts as a review, so the backend schedules it.
  const review = useMutation({
    mutationFn: (wordId: string) => submitVocabularyReview(Number(wordId), known.has(wordId) ? 0 : 2),
    onSuccess: () => Promise.all([
      cache.invalidateQueries({ queryKey: vocabularyProgressKey }),
      cache.invalidateQueries({ queryKey: ['vocabulary', 'stats'] }),
      cache.invalidateQueries({ queryKey: dueVocabularyKey }),
    ]),
  });
  if (!course.data) {
    return <Loading missing={!id} pending={id !== null && course.isPending} error={course.error} retry={() => void course.refetch()} />;
  }
  const words = course.data.entries.map((entry): DeckWord => ({
    id: String(entry.id), term: entry.term, reading: entry.reading ?? '', meaning: entry.meaning,
    ...(entry.example ? { example: entry.example } : {}),
  }));
  return (
    <Deck key={words.length} href={`/vocabulary/deck/${id}?kind=course`} quiz={quiz} title={course.data.title}
      tags={[course.data.level, 'Có sẵn'].filter(Boolean)} words={words} known={known} saving={review.isPending}
      error={review.isError ? 'Chưa lưu được lượt học. Hãy thử lại.' : ''}
      onToggleKnown={(wordId) => review.mutateAsync(wordId).then(() => true, () => false)} />
  );
}

function SetDeck({ id, quiz }: { id: string; quiz: boolean }) {
  const router = useRouter();
  const cache = useQueryClient();
  const set = useQuery({ queryKey: [...setsKey, id], queryFn: ({ signal }) => getVocabularySet(id, signal) });
  const words = useQuery({ queryKey: [...setsKey, id, 'words'], queryFn: ({ signal }) => getVocabularySetWords(id, signal) });
  const marks = useKnownWords();
  const copy = useMutation({
    mutationFn: () => copyVocabularySet(id),
    onSuccess: async (created) => {
      await cache.invalidateQueries({ queryKey: setsKey });
      router.replace(`/vocabulary/deck/${created.id}?kind=set` as Href);
    },
  });
  if (!set.data || !words.data) {
    return <Loading pending={set.isPending || words.isPending} error={set.error ?? words.error}
      retry={() => { void set.refetch(); void words.refetch(); }} />;
  }
  const cards = words.data.map((word): DeckWord => ({
    id: word.id, term: word.japanese, reading: word.reading, meaning: word.meaning,
    ...(word.example ? { example: word.example } : {}),
    ...(word.exampleMeaning ? { exampleMeaning: word.exampleMeaning } : {}),
  }));
  const edit: Action = set.data.canEdit
    ? { label: 'Sửa bộ', onPress: () => router.push({ pathname: '/vocabulary/sets/[setId]', params: { setId: id } }) }
    : { label: 'Sao chép', onPress: () => copy.mutate(), disabled: copy.isPending };
  return (
    <Deck key={cards.length} href={`/vocabulary/deck/${id}?kind=set`} quiz={quiz} title={set.data.title}
      description={set.data.description} tags={[set.data.level ?? '', set.data.canEdit ? 'Của bạn' : 'Cộng đồng'].filter(Boolean)}
      words={cards} known={new Set(marks.of(id))} saving={!marks.ready} actions={[edit]}
      error={copy.isError ? 'Chưa sao chép được bộ từ.' : ''}
      onToggleKnown={async (wordId) => { marks.toggle(id, wordId); return true; }} />
  );
}

function Deck({ href, quiz, title, description, tags, words, known, saving, error, actions = [], onToggleKnown }: {
  /** This deck's own address, without the quiz flag. */
  href: string;
  quiz: boolean;
  title: string;
  description?: string;
  tags: string[];
  words: DeckWord[];
  known: ReadonlySet<string>;
  saving: boolean;
  error: string;
  actions?: Action[];
  /** Resolves to whether the mark was changed. */
  onToggleKnown: (wordId: string) => Promise<boolean>;
}) {
  const router = useRouter();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [order, setOrder] = useState(() => words.map((_, index) => index));
  const [shuffled, setShuffled] = useState(false);
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const [listLimit, setListLimit] = useState(LIST_PAGE);
  const [exported, setExported] = useState('');
  const speech = useStudySpeech(words.map((word) => word.term));
  const wordIndex = order[Math.min(position, order.length - 1)];
  const card = words[wordIndex] as DeckWord | undefined;
  const knownCount = words.filter((word) => known.has(word.id)).length;

  if (quiz) {
    return (
      <VocabularyQuiz back={root} words={words.map((word, index) => ({
        id: index + 1, term: word.term, reading: word.reading || null, meaning: word.meaning,
        example: word.example ?? null, level: null,
      }))} />
    );
  }

  const go = (next: number) => {
    speech.stop();
    setFlipped(false);
    setPosition(Math.max(0, Math.min(order.length - 1, next)));
  };
  const shuffle = () => {
    setOrder(shuffled ? words.map((_, index) => index) : shuffledOrder(words.length));
    setShuffled(!shuffled);
    go(0);
  };
  const toggleKnown = async () => {
    if (!card || saving) return;
    const marking = !known.has(card.id);
    const at = position;
    if (await onToggleKnown(card.id) && marking) go(at + 1);
  };
  const download = async () => {
    setExported('');
    try {
      const outcome = await exportCsv(title, words.map((word) => ({
        japanese: word.term, reading: word.reading || word.term, meaning: word.meaning,
        example: word.example, exampleMeaning: word.exampleMeaning,
      })));
      if (outcome === 'saved') setExported('Đã lưu file CSV.');
    } catch {
      setExported('Chưa lưu được file. Hãy chọn thư mục khác.');
    }
  };

  return (
    <StudyScreen title={title} subtitle={description} largeTitle back={root} scrollRef={scroll}>
      <View style={styles.row}>
        <Button label="Luyện tập" strong disabled={!words.length} onPress={() => router.push(`${href}&mode=quiz` as Href)} />
        <Button label="Xuất CSV" disabled={!words.length} onPress={() => void download()} />
        {actions.map((action) => <Button key={action.label} {...action} />)}
      </View>
      {!!exported && <StudyText>{exported}</StudyText>}
      <View style={styles.row}>
        {tags.map((tag) => <Tag key={tag} text={tag} />)}
      </View>
      <View style={styles.row}>
        <Count color="#6366F1" value={words.length} label="Từ" />
        <Count color="#10B981" value={knownCount} label="Đã thuộc" />
        <Count color="#F97316" value={words.length - knownCount} label="Còn lại" />
      </View>

      {!card ? <StudyPanel><StudyText>Bộ này chưa có từ vựng.</StudyText></StudyPanel> : (
        <>
          <Flashcard
            card={card} flipped={flipped} known={known.has(card.id)} shuffled={shuffled} saving={saving}
            playing={speech.playing && speech.index === wordIndex}
            onFlip={() => setFlipped((value) => !value)}
            onSpeak={() => (speech.playing ? speech.stop() : void speech.play(wordIndex))}
            onShuffle={shuffle} onKnown={() => void toggleKnown()}
          />
          {!!error && <StudyText>{error}</StudyText>}
          {speech.failed && <StudyText>Thiết bị chưa phát được giọng tiếng Nhật.</StudyText>}
          <Counter position={position} total={order.length} />
          <View style={styles.pages}>
            <StudyIconButton size={38} icon={icons.previous} label="Thẻ trước" disabled={position === 0} onPress={() => go(position - 1)} />
            {pageSlots(position, order.length).map((page, slot) => page === null
              ? <Gap key={`gap${slot}`} />
              : <Page key={page} page={page} current={page === position} onPress={() => go(page)} />)}
            <StudyIconButton size={38} icon={icons.next} label="Thẻ sau" disabled={position >= order.length - 1} onPress={() => go(position + 1)} />
          </View>

          <WordList
            words={words} open={listOpen} limit={listLimit} known={known}
            onToggle={() => setListOpen((value) => !value)}
            onMore={() => setListLimit((value) => value + LIST_PAGE)}
            onSpeak={(index) => void speech.play(index)}
            onPick={(index) => { go(order.indexOf(index)); scroll.current?.scrollTo({ y: 0, animated: true }); }}
          />
        </>
      )}
    </StudyScreen>
  );
}

function Flashcard({ card, flipped, known, shuffled, saving, playing, onFlip, onSpeak, onShuffle, onKnown }: {
  card: DeckWord; flipped: boolean; known: boolean; shuffled: boolean; saving: boolean; playing: boolean;
  onFlip: () => void; onSpeak: () => void; onShuffle: () => void; onKnown: () => void;
}) {
  const colors = useStudyColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.cardTop}>
        <Tag text={known ? 'Đã thuộc' : 'Chưa thuộc'} />
        <StudyIconButton size={40} icon={playing ? vocabularyIcons.pause : vocabularyIcons.speaker}
          label={playing ? 'Dừng phát' : 'Nghe phát âm'} onPress={onSpeak} />
      </View>
      <Pressable accessibilityRole="button" accessibilityHint="Lật thẻ" onPress={onFlip} style={styles.face}>
        <View style={styles.faceBox}>
          {flipped ? (
            <>
              <Text style={[styles.meaning, { color: colors.title }]}>{card.meaning}</Text>
              {!!card.example && <Text style={[styles.example, { color: colors.text }]}>{card.example}</Text>}
              {!!card.exampleMeaning && <Text style={[styles.hint, { color: colors.secondary }]}>{card.exampleMeaning}</Text>}
            </>
          ) : (
            <>
              <Text adjustsFontSizeToFit numberOfLines={2} style={[styles.term, { color: colors.title }]}>{card.term}</Text>
              {!!card.reading && card.reading !== card.term && <Text style={[styles.reading, { color: colors.secondary }]}>【{card.reading}】</Text>}
            </>
          )}
        </View>
        <Text style={[styles.hint, { color: colors.secondary }]}>Chạm để {flipped ? 'xem từ' : 'xem nghĩa'}</Text>
      </Pressable>
      <View style={styles.cardBar}>
        <Pressable accessibilityRole="button" accessibilityLabel={shuffled ? 'Trở về thứ tự gốc' : 'Xáo trộn thẻ'}
          accessibilityState={{ selected: shuffled }} onPress={onShuffle}
          style={({ pressed }) => [styles.barButton, { backgroundColor: shuffled ? 'rgba(59,130,246,0.32)' : 'rgba(59,130,246,0.12)' }, pressed && styles.pressed]}>
          <StudyIcon name={icons.shuffle} color="#3B82F6" size={22} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={known ? 'Bỏ đánh dấu đã thuộc' : 'Đã thuộc'}
          accessibilityState={{ selected: known, disabled: saving }} disabled={saving} onPress={onKnown}
          style={({ pressed }) => [styles.barButton, { backgroundColor: known ? 'rgba(16,185,129,0.4)' : 'rgba(16,185,129,0.14)' }, (pressed || saving) && styles.pressed]}>
          <StudyIcon name={vocabularyIcons.check} color="#10B981" size={24} />
        </Pressable>
      </View>
    </View>
  );
}

function WordList({ words, open, limit, known, onToggle, onMore, onSpeak, onPick }: {
  words: DeckWord[]; open: boolean; limit: number; known: ReadonlySet<string>;
  onToggle: () => void; onMore: () => void; onSpeak: (index: number) => void; onPick: (index: number) => void;
}) {
  const colors = useStudyColors();
  return (
    <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.listHeading}>
        <Text style={[styles.listTitle, { color: colors.title }]}>Danh sách từ vựng ({words.length})</Text>
        <StudyIcon name={open ? icons.up : icons.down} color={colors.icon} size={20} />
      </Pressable>
      {open && words.slice(0, limit).map((word, index) => (
        <View key={word.id} style={[styles.word, { borderTopColor: colors.divider }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Xem thẻ ${word.term}`} onPress={() => onPick(index)} style={styles.wordBody}>
            <View style={[styles.number, { backgroundColor: known.has(word.id) ? 'rgba(16,185,129,0.3)' : colors.iconFill }]}>
              <Text style={[styles.numberText, { color: colors.title }]}>{index + 1}</Text>
            </View>
            <Text style={[styles.wordTerm, { color: colors.title }]}>{word.term}</Text>
            <View style={styles.wordCopy}>
              <Text style={[styles.wordMeaning, { color: colors.title }]}>{word.meaning}</Text>
              {!!word.example && <Text style={[styles.hint, { color: colors.secondary }]}>{word.example}</Text>}
            </View>
          </Pressable>
          <StudyIconButton size={36} icon={vocabularyIcons.speaker} label={`Nghe ${word.term}`} onPress={() => onSpeak(index)} />
        </View>
      ))}
      {open && words.length > limit && (
        <View style={styles.more}><StudyActionButton secondary label="Xem thêm từ" onPress={onMore} /></View>
      )}
    </View>
  );
}

function Button({ label, onPress, disabled, strong }: Action & { strong?: boolean }) {
  const colors = useStudyColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, {
        borderColor: strong ? '#10B981' : colors.border, backgroundColor: strong ? 'rgba(16,185,129,0.16)' : colors.surface,
        opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
      }]}>
      <Text style={[styles.buttonText, { color: strong ? '#10B981' : colors.title }]}>{label}</Text>
    </Pressable>
  );
}

function Tag({ text }: { text: string }) {
  const colors = useStudyColors();
  return <View style={[styles.tag, { backgroundColor: colors.iconFill }]}><Text style={[styles.tagText, { color: colors.text }]}>{text}</Text></View>;
}

function Count({ color, value, label }: { color: string; value: number; label: string }) {
  const colors = useStudyColors();
  return (
    <View style={[styles.count, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.countValue, { color }]}>{value}</Text>
      <Text style={[styles.tagText, { color: colors.secondary }]}>{label}</Text>
    </View>
  );
}

function Counter({ position, total }: { position: number; total: number }) {
  const colors = useStudyColors();
  return <Text accessibilityLiveRegion="polite" style={[styles.counter, { color: colors.title }]}>{position + 1} / {total}</Text>;
}

function Gap() {
  const colors = useStudyColors();
  return <Text style={[styles.gap, { color: colors.secondary }]}>…</Text>;
}

function Page({ page, current, onPress }: { page: number; current: boolean; onPress: () => void }) {
  const colors = useStudyColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Thẻ ${page + 1}`} accessibilityState={{ selected: current }} onPress={onPress}
      style={[styles.page, { backgroundColor: current ? '#10B981' : colors.surface, borderColor: current ? '#10B981' : colors.border }]}>
      <Text style={[styles.pageText, { color: current ? '#FFFFFF' : colors.title }]}>{page + 1}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { minHeight: 40, paddingHorizontal: 14, borderRadius: 11, borderWidth: 1, justifyContent: 'center' },
  buttonText: { fontSize: 13, fontWeight: '700' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  tagText: { fontSize: 12, fontWeight: '600' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 34, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  dot: { width: 9, height: 9, borderRadius: 5 },
  countValue: { fontSize: 14, fontWeight: '800' },
  card: { borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  face: { minHeight: 220, justifyContent: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 14 },
  faceBox: { borderRadius: 16, backgroundColor: 'rgba(132,204,22,0.16)', paddingVertical: 24, paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  term: { fontSize: 38, fontWeight: '800', textAlign: 'center' },
  reading: { fontSize: 16, textAlign: 'center' },
  meaning: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  example: { fontSize: 15, textAlign: 'center' },
  hint: { fontSize: 12, textAlign: 'center' },
  cardBar: { flexDirection: 'row' },
  barButton: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  counter: { textAlign: 'center', fontSize: 15, fontWeight: '700' },
  pages: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 },
  page: { minWidth: 34, height: 38, paddingHorizontal: 4, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pageText: { fontSize: 13, fontWeight: '700' },
  gap: { minWidth: 16, textAlign: 'center' },
  list: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginTop: 6 },
  listHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 50, paddingHorizontal: 14 },
  listTitle: { fontSize: 15, fontWeight: '800' },
  word: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 8, borderTopWidth: StyleSheet.hairlineWidth },
  wordBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingLeft: 12 },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 12, fontWeight: '700' },
  wordTerm: { width: '32%', fontSize: 16, fontWeight: '600' },
  wordCopy: { flex: 1, gap: 2, alignItems: 'flex-start' },
  wordMeaning: { fontSize: 14, fontWeight: '600' },
  more: { padding: 10 },
  pressed: { opacity: 0.7 },
});
