import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { StudyIcon, studySymbol } from '@/components/ui/study-icon';
import { StudyIconButton, StudyPanel, StudyProgressBar, StudyScreen, StudyText } from '@/components/ui/study-screen';
import { Button, green, greenWash, lessonHref, practiceHref, red, Tag, trackHref, trackIcons, useTrackColors } from '@/features/tracks/components/parts';
import { SpeakExercise } from '@/features/tracks/components/speak-exercise';
import { findLesson, findTrack, lessonsOf } from '@/features/tracks/data/catalog';
import {
  gapSentence, isTypedCorrect, modesFor, practiceModes, questions, TEST_PASS_PERCENT, testQuestions, type Mode, type Question,
} from '@/features/tracks/data/practice';
import { isUnlocked, markCompleted, markPassed, passedCount, progressKey } from '@/features/tracks/data/progress';
import type { Lesson, Track, Unit } from '@/features/tracks/data/types';
import { useTrackProgress } from '@/features/tracks/hooks/use-track-progress';
import { useStudySpeech } from '@/shared/hooks/use-study-speech';

const modeStyle = {
  meaning: { icon: studySymbol('checklist', 'checklist'), color: '#22C55E' },
  listen: { icon: studySymbol('headphones', 'headphones'), color: '#3B82F6' },
  type: { icon: studySymbol('keyboard', 'keyboard'), color: '#F97316' },
  fill: { icon: studySymbol('pencil', 'edit'), color: '#8B5CF6' },
  speak: { icon: studySymbol('mic', 'mic'), color: '#F43F5E' },
} as const;

export function TrackPractice() {
  const { trackId, lessonId, mode } = useLocalSearchParams<{ trackId: string; lessonId: string; mode?: string }>();
  const { progress, ready } = useTrackProgress();
  const track = findTrack(trackId);
  const found = track && findLesson(track, lessonId);
  const unavailable = (message: string) => (
    <StudyScreen title="Luyện tập" back={track ? trackHref(track.id) : '/courses'}><StudyPanel><StudyText>{message}</StudyText></StudyPanel></StudyScreen>
  );
  if (!track || !found) return unavailable('Không tìm thấy bài học này.');
  if (!ready) return unavailable('Đang đọc tiến độ…');
  if (!isUnlocked(progress, track.id, lessonsOf(track), found.index)) return unavailable('Bài này đang khóa. Hoàn thành bài trước để học.');
  const { lesson, unit } = found;
  if (lesson.kind === 'test') return <Runner key={lesson.id} track={track} lesson={lesson} unit={unit} mode="test" />;
  const chosen = modesFor(lesson.kind).find((item) => item === mode);
  return chosen ? <Runner key={`${lesson.id}-${chosen}`} track={track} lesson={lesson} unit={unit} mode={chosen} />
    : <Picker track={track} lesson={lesson} />;
}

function Picker({ track, lesson }: { track: Track; lesson: Lesson }) {
  const router = useRouter();
  const colors = useTrackColors();
  const { progress } = useTrackProgress();
  const ids = lesson.items.map((item) => item.id);
  return (
    <StudyScreen title="Chọn dạng luyện tập" subtitle={lesson.title} back={lessonHref(track.id, lesson.id)} largeTitle>
      {modesFor(lesson.kind).map((mode) => {
        const done = passedCount(progress, progressKey(track.id, lesson.id), mode, ids);
        return (
          <Pressable key={mode} accessibilityRole="button"
            accessibilityLabel={`${practiceModes[mode].title}, đã đúng ${done} trên ${ids.length} câu`}
            onPress={() => router.push(practiceHref(track.id, lesson.id, mode))} style={({ pressed }) => pressed && styles.pressed}>
            <StudyPanel style={styles.mode}>
              <View style={[styles.modeIcon, { backgroundColor: modeStyle[mode].color }]}>
                <StudyIcon name={modeStyle[mode].icon} color="#FFFFFF" size={24} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.modeTitle, { color: colors.title }]}>{practiceModes[mode].title}</Text>
                <Text style={[styles.modeHint, { color: colors.secondary }]}>{practiceModes[mode].hint}</Text>
                <Tag text={`${done}/${ids.length} câu`} highlight={done === ids.length} />
              </View>
              <StudyIcon name={trackIcons.next} color={colors.icon} size={18} />
            </StudyPanel>
          </Pressable>
        );
      })}
    </StudyScreen>
  );
}

const makeQuestions = (lesson: Lesson, unit: Unit, mode: Mode | 'test') =>
  mode === 'test' ? testQuestions(unit) : questions(lesson.items, mode);

type Answer = { correct: boolean; given: string };

/** One round of questions: answer, see whether it was right, move on. */
function Runner({ track, lesson, unit, mode }: { track: Track; lesson: Lesson; unit: Unit; mode: Mode | 'test' }) {
  const router = useRouter();
  const colors = useTrackColors();
  const { update } = useTrackProgress();
  const [queue, setQueue] = useState(() => makeQuestions(lesson, unit, mode));
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [jumping, setJumping] = useState(false);
  const [finished, setFinished] = useState(false);
  const speech = useStudySpeech(queue.map((entry) => entry.item.term));
  const current = queue[index];
  const answer = answers[index];
  const correct = Object.values(answers).filter((entry) => entry.correct).length;
  const wrong = queue.filter((_, position) => !answers[position]?.correct);
  const key = progressKey(track.id, lesson.id);
  const title = mode === 'test' ? 'Kiểm tra' : practiceModes[mode].title;

  const go = (next: number) => {
    speech.stop();
    setJumping(false);
    setIndex(next);
  };
  const submit = (right: boolean, given: string) => {
    setAnswers((old) => ({ ...old, [index]: { correct: right, given } }));
    if (right && mode !== 'test') update((old) => markPassed(old, key, mode, current.item.id, Date.now()));
  };
  const retry = () => setAnswers((old) => Object.fromEntries(Object.entries(old).filter(([at]) => Number(at) !== index)));
  const advance = () => {
    if (index + 1 < queue.length) return go(index + 1);
    speech.stop();
    setFinished(true);
    const right = queue.filter((_, position) => answers[position]?.correct).length;
    if (mode === 'test' && right * 100 >= queue.length * TEST_PASS_PERCENT) update((old) => markCompleted(old, key, Date.now()));
  };
  const restart = (next: Question[]) => {
    setQueue(next);
    setRound((value) => value + 1);
    setAnswers({});
    setFinished(false);
    go(0);
  };

  const footer = answer && !finished && (
    <View accessibilityLiveRegion="polite" style={[styles.feedback, { borderColor: answer.correct ? green : red, backgroundColor: colors.surface }]}>
      <Text style={[styles.feedbackTitle, { color: answer.correct ? green : red }]}>
        {answer.correct ? '✓ Chính xác!' : mode === 'speak' ? 'Chưa đạt. Thử đọc lại.' : '✗ Chưa đúng'}
        {mode === 'speak' ? ` · ${answer.given} điểm` : ''}
      </Text>
      {mode !== 'speak' && (
        <Text style={[styles.solution, { color: colors.title }]}>
          {current.item.term}{current.item.reading ? `（${current.item.reading}）` : ''} — {current.item.meaning}
        </Text>
      )}
      <View style={styles.buttons}>
        {!answer.correct && mode !== 'test' && <Button outline label="Thử lại" onPress={retry} />}
        <Button label="Tiếp tục" tone={answer.correct ? green : red} onPress={advance} />
      </View>
    </View>
  );

  if (finished) {
    const percent = Math.round(correct / queue.length * 100);
    const passed = percent >= TEST_PASS_PERCENT;
    return (
      <StudyScreen title="Kết quả" back={lessonHref(track.id, lesson.id)} largeTitle>
        <StudyPanel style={styles.summary}>
          <Text style={[styles.score, { color: mode !== 'test' || passed ? green : red }]}>{correct}/{queue.length}</Text>
          <StudyText heading>{mode === 'test' ? passed ? 'Bạn đã qua bài kiểm tra!' : `Chưa đạt ${TEST_PASS_PERCENT}%` : 'Đã xong lượt luyện'}</StudyText>
          <StudyText>{percent}% câu đúng</StudyText>
        </StudyPanel>
        <View style={styles.buttons}>
          {mode === 'test'
            ? <Button outline label="Làm lại" onPress={() => restart(testQuestions(unit))} />
            : wrong.length > 0 && <Button outline label={`Làm lại ${wrong.length} câu sai`} onPress={() => restart(wrong)} />}
          <Button label={mode === 'test' ? 'Về lộ trình' : 'Xong'}
            onPress={() => router.dismissTo(mode === 'test' ? trackHref(track.id) : lessonHref(track.id, lesson.id))} />
        </View>
      </StudyScreen>
    );
  }

  return (
    <StudyScreen title={title} subtitle={lesson.title} back={lessonHref(track.id, lesson.id)} footer={footer}
      restartKey={`${round}-${index}`}
      action={<StudyIconButton icon={trackIcons.list} label="Danh sách câu" selected={jumping} onPress={() => setJumping((value) => !value)} />}>
      <View style={styles.progress}>
        <StudyProgressBar fraction={(index + (answer ? 1 : 0)) / queue.length} style={styles.flex} />
        <Text style={[styles.counter, { color: green }]}>{index + 1}/{queue.length}</Text>
      </View>
      {jumping && (
        <View style={styles.jump}>
          {queue.map((entry, position) => (
            <Pressable key={entry.item.id} accessibilityRole="button" accessibilityLabel={`Câu ${position + 1}`}
              accessibilityState={{ selected: position === index }} onPress={() => go(position)}
              style={[styles.dot, {
                borderColor: position === index ? green : colors.border,
                backgroundColor: answers[position] ? answers[position].correct ? greenWash : 'rgba(239,68,68,0.2)' : colors.surface,
              }]}>
              <Text style={[styles.counter, { color: colors.title }]}>{position + 1}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {current.mode === 'speak' ? (
        <SpeakExercise key={`${round}-${index}`} item={current.item} answered={!!answer}
          onScore={(score, right) => submit(right, String(score))}
          onPrevious={index > 0 ? () => go(index - 1) : undefined}
          onNext={index + 1 < queue.length ? () => go(index + 1) : undefined} />
      ) : current.mode === 'meaning' || current.mode === 'fill' ? (
        <Choices key={`${round}-${index}`} question={current} answer={answer} onSubmit={submit} />
      ) : (
        <Typed key={`${round}-${index}`} question={current} answered={!!answer} onSubmit={submit}
          onSpeak={() => void speech.play(index)} />
      )}
      {speech.failed && <StudyText>Thiết bị chưa phát được giọng tiếng Nhật.</StudyText>}
    </StudyScreen>
  );
}

function Choices({ question, answer, onSubmit }: { question: Question; answer?: Answer; onSubmit: (right: boolean, given: string) => void }) {
  const colors = useTrackColors();
  const fill = question.mode === 'fill';
  return (
    <>
      <StudyPanel style={styles.prompt}>
        <Tag text={fill ? 'Điền vào chỗ trống' : 'Nghĩa là gì?'} highlight />
        <Text style={[fill ? styles.sentence : styles.term, { color: colors.title }]}>{fill ? gapSentence(question.item) : question.item.term}</Text>
        <Text style={[styles.small, { color: colors.secondary }]}>{fill ? question.item.exampleVi : question.item.reading}</Text>
      </StudyPanel>
      {question.options.map((option) => {
        const right = !!answer && option === question.answer;
        const chosenWrong = !!answer && option === answer.given && !answer.correct;
        return (
          <Pressable key={option} accessibilityRole="button" accessibilityState={{ disabled: !!answer, selected: option === answer?.given }}
            disabled={!!answer} onPress={() => onSubmit(option === question.answer, option)}
            style={({ pressed }) => [styles.option, {
              borderColor: right ? green : chosenWrong ? red : colors.border,
              backgroundColor: right ? greenWash : chosenWrong ? 'rgba(239,68,68,0.16)' : colors.surface,
            }, pressed && styles.pressed]}>
            <Text style={[styles.optionText, { color: colors.title }]}>{option}</Text>
          </Pressable>
        );
      })}
    </>
  );
}

function Typed({ question, answered, onSubmit, onSpeak }: {
  question: Question; answered: boolean; onSubmit: (right: boolean, given: string) => void; onSpeak: () => void;
}) {
  const colors = useTrackColors();
  const [value, setValue] = useState('');
  // Vietnamese keyboards turn romaji into accented letters (sensei -> sếni), so plain Latin input is the default.
  const [latin, setLatin] = useState(true);
  const listen = question.mode === 'listen';
  const check = () => {
    if (value.trim() && !answered) onSubmit(isTypedCorrect(question.item, value), value);
  };
  return (
    <>
      <StudyPanel style={styles.prompt}>
        <Tag text={listen ? 'Nghe rồi gõ lại' : 'Viết từ có nghĩa'} highlight />
        {listen ? <Button label="Nghe" icon={trackIcons.speaker} onPress={onSpeak} />
          : <Text style={[styles.sentence, { color: colors.title }]}>{question.item.meaning}</Text>}
      </StudyPanel>
      {/* A new key makes the keyboard change take effect. */}
      <TextInput key={latin ? 'latin' : 'any'} value={value} onChangeText={setValue} editable={!answered} autoCapitalize="none" autoCorrect={false}
        keyboardType={latin ? Platform.OS === 'ios' ? 'ascii-capable' : 'visible-password' : 'default'}
        onSubmitEditing={check} accessibilityLabel="Câu trả lời" placeholder={latin ? 'Gõ romaji' : 'Gõ kana hoặc kanji'}
        placeholderTextColor={colors.secondary}
        style={[styles.input, { color: colors.title, backgroundColor: colors.surface, borderColor: colors.border }]} />
      {!answered && (
        <View style={styles.buttons}>
          <Button outline label={latin ? 'Dùng bàn phím Nhật' : 'Gõ romaji'}
            onPress={() => { setLatin((old) => !old); setValue(''); }} />
          <Button label="Kiểm tra" disabled={!value.trim()} onPress={check} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  pressed: { opacity: 0.72 },
  small: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 90 },
  modeIcon: { width: 50, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeTitle: { fontSize: 15, fontWeight: '800' },
  modeHint: { fontSize: 12, fontWeight: '500' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  counter: { fontSize: 13, fontWeight: '800' },
  jump: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dot: { width: 38, height: 38, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  prompt: { flexDirection: 'column', alignItems: 'center', gap: 10, paddingVertical: 22 },
  term: { fontSize: 36, fontWeight: '800' },
  sentence: { fontSize: 21, lineHeight: 30, fontWeight: '700', textAlign: 'center' },
  option: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center' },
  optionText: { fontSize: 16, fontWeight: '600' },
  input: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 18 },
  buttons: { flexDirection: 'row', gap: 10 },
  feedback: { borderTopWidth: 2, padding: 14, gap: 8 },
  feedbackTitle: { fontSize: 16, fontWeight: '800' },
  solution: { fontSize: 14, fontWeight: '600' },
  summary: { flexDirection: 'column', alignItems: 'center', gap: 6, paddingVertical: 26 },
  score: { fontSize: 44, fontWeight: '800' },
});
