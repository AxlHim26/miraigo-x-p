import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { LearnerLoadState } from '@/components/ui/learner-detail';
import { StudyIcon, studySymbol, type StudySymbol } from '@/components/ui/study-icon';
import { StudyIconButton, StudyPanel, StudyPills, StudyScreen, StudyText, useStudyColors } from '@/components/ui/study-screen';
import { ReviewCalendar } from '@/features/vocabulary/components/review-calendar';
import { SetCard } from '@/features/vocabulary/components/set-card';
import { VocabularySearch } from '@/features/vocabulary/components/vocabulary-dashboard';
import { VocabularyRow, vocabularyIcons } from '@/features/vocabulary/components/vocabulary-ui';
import { reviewsByDay } from '@/features/vocabulary/data/review-calendar';
import { vocabularyDay, vocabularySessionHref } from '@/features/vocabulary/data/vocabulary-study';
import { useKnownWords } from '@/features/vocabulary/hooks/use-known-words';
import { useVocabularyCatalog, useVocabularyProgress, vocabularyLevels } from '@/features/vocabulary/hooks/use-vocabulary-data';
import { listVocabularySets, setsKey, type VocabularySet } from '@/features/vocabulary/services/vocabulary-sets-service';
import { normalizeStudySearch } from '@/shared/utils/study-search';

const icons = {
  words: studySymbol('character.book.closed', 'book_2'),
  quiz: studySymbol('questionmark.circle', 'help'),
  learn: studySymbol('play.circle', 'play_circle'),
  add: studySymbol('plus.circle.fill', 'add_circle'),
  upload: studySymbol('square.and.arrow.up', 'upload'),
};
const PAGE = 6;

export const deckHref = (kind: 'course' | 'set', id: string | number) => `/vocabulary/deck/${id}?kind=${kind}` as Href;
const toolHref = (action: string) => `/vocabulary/tools?action=${action}` as Href;

export function FlashcardHub() {
  const [searching, setSearching] = useState(false);
  return (
    <StudyScreen title="Flashcards" hint="単語帳" largeTitle
      action={<StudyIconButton icon={vocabularyIcons.search} label={searching ? 'Đóng tìm kiếm' : 'Tìm từ vựng'}
        selected={searching} onPress={() => setSearching((open) => !open)} />}>
      {searching ? <VocabularySearch /> : <Overview />}
    </StudyScreen>
  );
}

function Overview() {
  const router = useRouter();
  const colors = useStudyColors();
  const [today] = useState(vocabularyDay);
  const { progress, stats } = useVocabularyProgress();
  const own = useQuery({ queryKey: [...setsKey, 'list', false], queryFn: ({ signal }) => listVocabularySets(false, signal) });
  const learning = stats.data?.totalLearning;
  const ownWords = own.data?.reduce((sum, set) => sum + set.wordCount, 0);
  const due = stats.data?.dueForReview;

  return (
    <>
      <Summary tint={colors.iconFill} icon={icons.words} title="Tổng số từ vựng"
        value={learning === undefined || ownWords === undefined ? '—' : learning + ownWords}
        caption={`${learning ?? '—'} từ đang học · ${ownWords ?? '—'} từ trong bộ của bạn`}>
        <Solid label="Xem lại từ vựng" color={colors.primary}
          onPress={() => router.push('/vocabulary/topics?filter=Đã học' as Href)} />
      </Summary>

      <Summary tint={colors.iconFill} icon={vocabularyIcons.repeat} title="Từ vựng cần ôn tập" value={due ?? '—'}
        caption="Ôn đúng lịch để nhớ từ lâu hơn.">
        <Solid label="Ôn tập ngay" color={colors.primary} disabled={!due} onPress={() => router.push('/vocabulary/review')} />
        <ReviewCalendar today={today} reviews={reviewsByDay(progress.data ?? [], today)} />
      </Summary>
      {(stats.isError || progress.isError) && (
        <LearnerLoadState pending={false} error={stats.error ?? progress.error}
          retry={() => { void stats.refetch(); void progress.refetch(); }} />
      )}

      <Feature tint="rgba(242,153,74,0.16)" color="#E08A38" icon={icons.quiz} title="Kiểm tra"
        onPress={() => router.push(vocabularySessionHref('quiz'))} />
      <Feature tint="rgba(151,102,214,0.18)" color="#8B5CD0" icon={icons.learn} title="Học từ vựng"
        onPress={() => router.push(vocabularySessionHref('new'))} />

      <View style={[styles.actions, { backgroundColor: 'rgba(244,114,114,0.10)' }]}>
        <Action label="Thêm từ vựng mới" icon={icons.add} onPress={() => router.push(toolHref('add'))} />
        <Action label="Tạo bộ từ" icon={icons.add} onPress={() => router.push(toolHref('create'))} />
        <Action label="Import từ" icon={icons.add} onPress={() => router.push(toolHref('import'))} />
        <Action label="Tạo từ vựng bằng AI" icon={icons.add} note="Chưa khả dụng" />
        <Action label="Export CSV" icon={icons.upload} onPress={() => router.push(toolHref('export'))} />
      </View>

      <OwnSets query={own} />
      <PopularDecks />
      <CommunitySets />

      <Section title="Khác" />
      <VocabularyRow icon={vocabularyIcons.book} title="Bảng chữ" subtitle="Hiragana và Katakana" onPress={() => router.push('/kana')} />
      <VocabularyRow icon={vocabularyIcons.list} title="Hán tự" subtitle="Tra cứu và ôn chữ Kanji" onPress={() => router.push('/kanji')} />
      <VocabularyRow icon={vocabularyIcons.chart} title="Thống kê từ vựng" onPress={() => router.push('/vocabulary/stats')} />
    </>
  );
}

function OwnSets({ query }: { query: { data?: VocabularySet[]; isPending: boolean; error: unknown; refetch: () => unknown } }) {
  const router = useRouter();
  const known = useKnownWords();
  const [limit, setLimit] = useState(PAGE);
  return (
    <>
      <Section title="Bộ từ của bạn" subtitle="Bộ từ bạn đã tạo. Bấm để học." />
      <LearnerLoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {query.data?.length === 0 && <StudyPanel><StudyText>Bạn chưa có bộ từ nào.</StudyText></StudyPanel>}
      {query.data?.slice(0, limit).map((set) => (
        <SetCard key={set.id} badge={set.level ?? '日'} title={set.title}
          meta={`${set.wordCount} từ${set.isCommunity ? ' · Đang chia sẻ' : ''}`} description={set.description}
          known={Math.min(known.of(set.id).length, set.wordCount)} total={set.wordCount}
          onPress={() => router.push(deckHref('set', set.id))} />
      ))}
      <More shown={limit} total={query.data?.length ?? 0} onPress={() => setLimit((value) => value + PAGE)} />
    </>
  );
}

/** The courses provided with the app, offered as ready-made decks. */
function PopularDecks() {
  const router = useRouter();
  const catalog = useVocabularyCatalog();
  const { progress } = useVocabularyProgress();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<'Tất cả' | typeof vocabularyLevels[number]>('Tất cả');
  const [limit, setLimit] = useState(PAGE);
  const needle = normalizeStudySearch(search);
  const matches = (catalog.data?.pages.flatMap((page) => page.courses) ?? []).filter((course) =>
    (level === 'Tất cả' || course.level?.toUpperCase() === level)
    && (!needle || normalizeStudySearch(course.title).includes(needle)));

  return (
    <>
      <Section title="Flashcard phổ biến" subtitle="Bộ từ có sẵn theo cấp độ JLPT." />
      <SearchBox label="Tìm bộ từ có sẵn" value={search} onChange={(value) => { setSearch(value); setLimit(PAGE); }} />
      <StudyPills options={['Tất cả', ...vocabularyLevels]} current={level} onSelect={(value) => { setLevel(value); setLimit(PAGE); }} />
      <LearnerLoadState pending={catalog.isPending} error={catalog.error} retry={() => void catalog.refetch()} />
      {matches.slice(0, limit).map((course) => (
        <SetCard key={course.id} badge={course.level || '日'} title={course.title} meta={`${course.totalWords} từ`}
          known={progress.data?.filter((entry) => entry.courseId === course.id && entry.repetitions > 0).length ?? 0}
          total={course.totalWords} onPress={() => router.push(deckHref('course', course.id))} />
      ))}
      {catalog.isSuccess && !matches.length && <StudyPanel><StudyText>Không có bộ từ phù hợp.</StudyText></StudyPanel>}
      <More shown={limit} total={matches.length} onPress={() => setLimit((value) => value + PAGE)} />
      {catalog.hasNextPage && <Solid label="Tải thêm chủ đề" color="#7A6258" disabled={catalog.isFetchingNextPage}
        onPress={() => void catalog.fetchNextPage()} />}
    </>
  );
}

function CommunitySets() {
  const router = useRouter();
  const known = useKnownWords();
  const query = useQuery({ queryKey: [...setsKey, 'list', true], queryFn: ({ signal }) => listVocabularySets(true, signal) });
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const needle = normalizeStudySearch(search);
  const matches = (query.data ?? []).filter((set) =>
    !needle || [set.title, set.description ?? ''].some((text) => normalizeStudySearch(text).includes(needle)));

  return (
    <>
      <Section title="Từ cộng đồng" subtitle="Bộ từ do người học khác chia sẻ." />
      <SearchBox label="Tìm bộ từ cộng đồng" value={search} onChange={(value) => { setSearch(value); setLimit(PAGE); }} />
      <LearnerLoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {matches.slice(0, limit).map((set) => (
        <SetCard key={set.id} badge={set.level ?? '日'} title={set.title} meta={`${set.wordCount} từ`}
          description={set.description} known={Math.min(known.of(set.id).length, set.wordCount)} total={set.wordCount}
          onPress={() => router.push(deckHref('set', set.id))} />
      ))}
      {query.isSuccess && !matches.length && <StudyPanel><StudyText>Chưa có bộ từ cộng đồng phù hợp.</StudyText></StudyPanel>}
      <More shown={limit} total={matches.length} onPress={() => setLimit((value) => value + PAGE)} />
    </>
  );
}

function Summary({ tint, icon, title, value, caption, children }: PropsWithChildren<{
  tint: string; icon: StudySymbol; title: string; value: number | string; caption: string;
}>) {
  const colors = useStudyColors();
  return (
    <View style={[styles.summary, { backgroundColor: tint }]}>
      <View style={styles.summaryTop}>
        <View style={[styles.circle, { backgroundColor: colors.surface }]}>
          <StudyIcon name={icon} color={colors.icon} size={22} />
        </View>
        <Text accessibilityRole="header" style={[styles.summaryTitle, { color: colors.title }]}>{title}</Text>
      </View>
      <Text style={[styles.value, { color: colors.title }]}>{value}</Text>
      <Text style={[styles.caption, { color: colors.text }]}>{caption}</Text>
      {children}
    </View>
  );
}

function Feature({ tint, color, icon, title, onPress }: {
  tint: string; color: string; icon: StudySymbol; title: string; onPress: () => void;
}) {
  const colors = useStudyColors();
  return (
    <View style={[styles.feature, { backgroundColor: tint }]}>
      <View style={[styles.featureIcon, { backgroundColor: tint }]}>
        <StudyIcon name={icon} color={color} size={34} />
      </View>
      <Text style={[styles.summaryTitle, { color: colors.title }]}>{title}</Text>
      <Solid centered label="Bắt đầu" accessibilityLabel={`Bắt đầu ${title.toLowerCase()}`} color={color} onPress={onPress} />
    </View>
  );
}

function Solid({ label, accessibilityLabel, color, disabled, centered, onPress }: {
  label: string; accessibilityLabel?: string; color: string; disabled?: boolean; centered?: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.solid, centered && styles.centered, { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Text style={styles.solidText}>{label}</Text>
    </Pressable>
  );
}

/** A row of the tools list; without `onPress` it is shown as unavailable. */
function Action({ label, icon, note, onPress }: { label: string; icon: StudySymbol; note?: string; onPress?: () => void }) {
  const colors = useStudyColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={note ? `${label}, ${note}` : label}
      accessibilityState={{ disabled: !onPress }} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [styles.actionRow, { backgroundColor: colors.surface, opacity: !onPress ? 0.55 : pressed ? 0.7 : 1 }]}>
      <StudyIcon name={icon} color={colors.icon} size={20} />
      <Text style={[styles.actionLabel, { color: colors.title }]}>{label}</Text>
      {!!note && <Text style={[styles.note, { color: colors.secondary }]}>{note}</Text>}
    </Pressable>
  );
}

function Section({ title, subtitle }: { title: string; subtitle?: string }) {
  const colors = useStudyColors();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.title }]}>{title}</Text>
      {!!subtitle && <Text style={[styles.caption, { color: colors.secondary }]}>{subtitle}</Text>}
    </View>
  );
}

function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const colors = useStudyColors();
  return (
    <TextInput value={value} onChangeText={onChange} accessibilityLabel={label} placeholder="Nhập để tìm kiếm"
      placeholderTextColor={colors.secondary} autoCapitalize="none"
      style={[styles.search, { color: colors.title, backgroundColor: colors.surface, borderColor: colors.border }]} />
  );
}

function More({ shown, total, onPress }: { shown: number; total: number; onPress: () => void }) {
  return total > shown ? <Solid label={`Xem thêm (${total - shown})`} color="#7A6258" onPress={onPress} /> : null;
}

const styles = StyleSheet.create({
  summary: { borderRadius: 18, padding: 14, gap: 8 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  circle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  summaryTitle: { fontSize: 16, fontWeight: '800' },
  value: { fontSize: 34, lineHeight: 40, fontWeight: '800' },
  caption: { fontSize: 13, fontWeight: '500' },
  solid: { alignSelf: 'flex-start', minHeight: 42, paddingHorizontal: 18, borderRadius: 12, justifyContent: 'center' },
  centered: { alignSelf: 'center' },
  solidText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  feature: { borderRadius: 18, paddingVertical: 20, alignItems: 'center', gap: 10 },
  featureIcon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  actions: { borderRadius: 18, padding: 10, gap: 6 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 12, borderRadius: 12 },
  actionLabel: { flex: 1, fontSize: 14, fontWeight: '600' },
  note: { fontSize: 11, fontWeight: '700' },
  section: { gap: 2, marginTop: 8 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  search: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, fontSize: 15, minHeight: 47 },
});
