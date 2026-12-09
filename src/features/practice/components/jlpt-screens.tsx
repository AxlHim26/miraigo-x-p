import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getMediaUrl, VOICE_CREDIT } from '@/components/ui/learner-detail';
import { JlptAudio } from '@/features/practice/components/jlpt-audio';
import { ExamBottomBar, ExamTimer, OptionRow, PassageBlock, QuestionGrid, QuestionHeader, QuestionStem } from '@/features/practice/components/jlpt-exam-parts';
import { ResultActions, ScoreHero, SectionRow, SubmitSummary } from '@/features/practice/components/jlpt-result-parts';
import { Hanko, InkButton, LoadState, Masthead, PaperScreen, PaperScroll, PaperSheet, Rule, RuleRow, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { TextTools } from '@/features/practice/components/ruby-text';
import { getJlptAttempt, getJlptExam, getJlptHistory, getJlptResult, saveJlptAnswer, startJlptAttempt, submitJlptAttempt, updateJlptSection } from '@/features/practice/services/jlpt-service';
import { KANJI_NUMBERS, useJlptTheme } from '@/features/practice/theme/jlpt-theme';
import type { JlptExamDetail, JlptStartAttemptResponse } from '@/features/practice/types/jlpt-schema';
import { parseRouteId } from '@/shared/utils/route-id';

const attemptKey = (id: number) => ['jlpt', 'attempt', id] as const;
const historyKey = ['jlpt', 'history'] as const;
const attemptHref = (attemptId: number) => ({ pathname: '/practice/jlpt/attempt/[attemptId]' as const, params: { attemptId } });
const resultHref = (attemptId: number) => ({ pathname: '/practice/jlpt/attempt/[attemptId]/result' as const, params: { attemptId } });
const useExam = (id: number | null) => useQuery({
  queryKey: ['jlpt', 'exam', id],
  queryFn: ({ signal }) => getJlptExam(id!, signal),
  enabled: id !== null,
  staleTime: 60_000,
});

/** The exam before it is started: its title as a headline, then its sections as a ruled list. */
export function JlptExamScreen() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const id = parseRouteId(examId);
  const exam = useExam(id);
  const router = useRouter();
  const queryClient = useQueryClient();
  const start = useMutation({
    mutationFn: (examId: number) => startJlptAttempt(examId),
    onSuccess: (session) => {
      queryClient.setQueryData(attemptKey(session.attemptId), session);
      void queryClient.invalidateQueries({ queryKey: historyKey });
      router.push(attemptHref(session.attemptId));
    },
  });
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.back()} backLabel="Đề thi" />
      <PaperScroll>
        <LoadState pending={id !== null && exam.isPending} error={exam.error} missing={!id} retry={() => void exam.refetch()} />
        {exam.data && (
          <>
            <Masthead kicker={`模擬試験 · ${exam.data.level}`} title={exam.data.title} note={`${exam.data.totalDurationMinutes} phút · ${exam.data.sections.length} phần thi`} />
            <Rule strong />
            {exam.data.sections.map((section, index) => (
              <RuleRow key={section.id} index={KANJI_NUMBERS[index]} title={section.title} meta={`${section.durationMinutes} phút · ${section.questions.length} câu`} />
            ))}
            {start.isError && <Txt color="shu" accessibilityLiveRegion="polite" style={styles.gap}>Chưa mở được lượt thi. Hãy thử lại.</Txt>}
            {exam.data.sections.length > 0 && (
              <InkButton solid label="Bắt đầu hoặc tiếp tục bài thi" disabled={start.isPending} onPress={() => start.mutate(exam.data.id)} style={styles.gap} />
            )}
          </>
        )}
      </PaperScroll>
    </PaperScreen>
  );
}

export function JlptAttemptScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const id = parseRouteId(attemptId);
  const router = useRouter();
  const session = useQuery({
    queryKey: ['jlpt', 'attempt', id],
    queryFn: ({ signal }) => getJlptAttempt(id!, signal),
    enabled: id !== null,
    refetchOnWindowFocus: false,
  });
  const exam = useExam(session.data?.examId ?? null);
  if (session.data && exam.data) {
    return <AttemptContent key={session.data.attemptId} session={session.data} sessionUpdatedAt={session.dataUpdatedAt} exam={exam.data} />;
  }
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace('/practice/jlpt/history')} backLabel="Lịch sử" />
      <PaperScroll>
        <LoadState pending={id !== null && (session.isPending || Boolean(session.data && exam.isPending))} error={session.error ?? exam.error} missing={!id} retry={() => void session.refetch()} />
      </PaperScroll>
    </PaperScreen>
  );
}

type ExamAction =
  | { type: 'start' | 'close'; sectionId: number }
  | { type: 'answer'; questionId: number; selectedOptionKey: string }
  | { type: 'submit' };

function AttemptContent({ session, sessionUpdatedAt, exam }: {
  session: JlptStartAttemptResponse;
  sessionUpdatedAt: number;
  exam: JlptExamDetail;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useJlptTheme();
  const [sectionId, setSectionId] = useState<number | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [confirm, setConfirm] = useState<'section' | 'exam' | null>(null);
  const [sheet, setSheet] = useState(false);
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [struck, setStruck] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(sessionUpdatedAt);
  const id = session.attemptId;
  const section = exam.sections.find((item) => item.id === sectionId);
  const timer = session.sectionAttempts?.find((item) => item.sectionId === sectionId);
  const elapsed = Math.max(0, Math.floor((now - sessionUpdatedAt) / 1000));
  const left = Math.max(0, session.remainingSeconds - elapsed);
  const sectionLeft = Math.max(0, Math.min(left, (timer?.remainingSeconds ?? 0) - elapsed));
  const open = session.status === 'IN_PROGRESS';

  useEffect(() => {
    if (!open) return;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [open]);

  const action = useMutation({
    mutationFn: async (cmd: ExamAction) => {
      if (cmd.type === 'submit') {
        await submitJlptAttempt(id);
        return;
      }
      if (cmd.type === 'answer') {
        await saveJlptAnswer(id, { questionId: cmd.questionId, selectedOptionKey: cmd.selectedOptionKey });
      } else {
        await updateJlptSection(id, cmd.sectionId, cmd.type === 'start' ? 'start' : 'submit');
      }
      // Read the authoritative remaining time and saved answers after each write.
      return getJlptAttempt(id);
    },
    onSuccess: (fresh, cmd) => {
      if (fresh) queryClient.setQueryData(attemptKey(id), fresh);
      if (cmd.type === 'start') {
        setSectionId(cmd.sectionId);
        setQuestionIndex(0);
      }
      if (cmd.type === 'close') setSectionId(null);
      if (cmd.type === 'submit') {
        void queryClient.invalidateQueries({ queryKey: attemptKey(id) });
        void queryClient.invalidateQueries({ queryKey: historyKey });
        router.replace(resultHref(id));
      }
      setConfirm(null);
    },
    onError: () => { void queryClient.invalidateQueries({ queryKey: attemptKey(id) }); },
  });


  const question = section?.questions[questionIndex];
  const audio = getMediaUrl(question?.audioUrl);
  const currentAnswer = session.answers.find((answer) => answer.questionId === question?.id)?.selectedOptionKey;
  const sectionSubmitted = timer?.sectionStatus === 'SUBMITTED';
  const allSubmitted = exam.sections.every((item) => session.sectionAttempts?.some((value) => value.sectionId === item.id && value.sectionStatus === 'SUBMITTED'));
  const isAnswered = (questionId: number) => session.answers.some((a) => a.questionId === questionId && Boolean(a.selectedOptionKey));
  const exitToList = () => { setSectionId(null); setConfirm(null); setSheet(false); };

  if (open && left > 0 && section && !sectionSubmitted) {
    const total = section.questions.length;
    const answeredFlags = section.questions.map((item) => isAnswered(item.id));
    const flaggedFlags = section.questions.map((item) => Boolean(flagged[item.id]));
    const answered = answeredFlags.filter(Boolean).length;
    const markKey = question ? `${question.id}:` : '';
    return (
      <PaperScreen>
        <ScreenBar onBack={exitToList} backLabel="Phần thi"
          right={(
            <View style={styles.barRight}>
              <ExamTimer sectionLeft={sectionLeft} left={left} />
              <InkButton label="Nộp" tone="shu" disabled={action.isPending} onPress={() => setConfirm('section')} style={styles.submit} />
            </View>
          )} />
        <QuestionHeader sectionTitle={section.title} answered={answeredFlags} flagged={flaggedFlags} current={questionIndex} total={total} />
        <PaperScroll contentStyle={styles.examBody}>
          {action.isError && <Txt color="shu" accessibilityLiveRegion="polite">Không cập nhật được bài thi. Kiểm tra kết nối và thử lại.</Txt>}
          {question ? (
            <>
              {question.passageText ? <PassageBlock text={question.passageText} /> : <TextTools />}
              <QuestionStem number={question.questionNumber ?? questionIndex + 1} prompt={question.prompt} />
              {audio && (
                <View style={styles.audio}>
                  <JlptAudio url={audio} />
                  <Txt size={12} color="soft">{VOICE_CREDIT}</Txt>
                </View>
              )}
              <View accessibilityRole="radiogroup">
                <Rule />
                {question.options.map((option, optionIndex) => (
                  <OptionRow key={option.key} optionKey={option.key} index={optionIndex} text={option.text} selected={currentAnswer === option.key}
                    struck={Boolean(struck[`${markKey}${option.key}`])}
                    onLongPress={() => setStruck((old) => ({ ...old, [`${markKey}${option.key}`]: !old[`${markKey}${option.key}`] }))}
                    disabled={action.isPending || sectionLeft === 0 || confirm !== null}
                    onPress={() => action.mutate({ type: 'answer', questionId: question.id, selectedOptionKey: option.key })} />
                ))}
              </View>
              <Txt size={12} color="soft">Chạm giữ một đáp án để gạch bỏ.</Txt>
            </>
          ) : <Txt>Phần này chưa có câu hỏi.</Txt>}
        </PaperScroll>
        <ExamBottomBar canPrev={questionIndex > 0} canNext={questionIndex < total - 1} disabled={action.isPending}
          onPrev={() => setQuestionIndex((i) => i - 1)} onNext={() => setQuestionIndex((i) => i + 1)}
          flagged={Boolean(question && flagged[question.id])} onFlag={() => question && setFlagged((old) => ({ ...old, [question.id]: !old[question.id] }))}
          position={`${questionIndex + 1}/${total}`} onList={() => setSheet(true)} />
        <PaperSheet visible={sheet} onClose={() => setSheet(false)} title="Danh sách câu hỏi">
          <QuestionGrid current={questionIndex} onSelect={(index) => { setQuestionIndex(index); setSheet(false); }} answered={answeredFlags} flagged={flaggedFlags} />
          <Txt size={13} color="soft">Ô đen: đã chọn đáp án · Viền đỏ: câu đang xem · Chấm đỏ: đã đánh dấu</Txt>
        </PaperSheet>
        <PaperSheet visible={confirm === 'section'} onClose={() => setConfirm(null)} title="Nộp phần thi này?">
          <SubmitSummary total={total} answered={answered} />
          <View style={styles.confirm}>
            <InkButton label="Làm tiếp" disabled={action.isPending} onPress={() => setConfirm(null)} style={styles.confirmButton} />
            <InkButton solid tone="shu" label="Nộp phần này" disabled={action.isPending} onPress={() => action.mutate({ type: 'close', sectionId: section.id })} style={styles.confirmButton} />
          </View>
        </PaperSheet>
      </PaperScreen>
    );
  }

  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace('/practice/jlpt/history')} backLabel="Lịch sử" right={open && left > 0 ? <ExamTimer left={left} /> : undefined} />
      <PaperScroll>
        <Masthead kicker={`模擬試験 · ${exam.level}`} title={exam.title} note={open && left > 0 ? 'Chọn một phần thi để làm. Mỗi phần có đồng hồ riêng.' : undefined} />
        {action.isError && <Txt color="shu" accessibilityLiveRegion="polite">Không cập nhật được bài thi. Kiểm tra kết nối và thử lại.</Txt>}
        {!open ? (
          <InkButton solid label="Xem kết quả" onPress={() => router.replace(resultHref(id))} />
        ) : left === 0 ? (
          <InkButton solid label="Hết giờ — xem kết quả" onPress={() => router.replace(resultHref(id))} />
        ) : (
          <>
            <Rule strong />
            {exam.sections.map((item, index) => {
              const status = session.sectionAttempts?.find((attempt) => attempt.sectionId === item.id)?.sectionStatus;
              const done = item.questions.filter((q) => isAnswered(q.id)).length;
              const share = item.questions.length > 0 ? done / item.questions.length : 0;
              const submitted = status === 'SUBMITTED';
              return (
                <RuleRow key={item.id} index={KANJI_NUMBERS[index]} title={item.title}
                  meta={`${item.durationMinutes} phút · ${done}/${item.questions.length} câu đã chọn`}
                  accessibilityLabel={`${item.title}, ${submitted ? 'đã nộp' : status ? 'tiếp tục phần thi' : 'bắt đầu phần thi'}`}
                  onPress={submitted || action.isPending || confirm !== null ? undefined : () => action.mutate({ type: 'start', sectionId: item.id })}
                  right={submitted ? <Hanko text="済" tone="matsu" size={44} /> : <Txt size={13} weight="700" color="ai">{status ? 'Tiếp tục →' : 'Bắt đầu →'}</Txt>}>
                  <View style={[styles.line, { backgroundColor: t.rule }]}><View style={{ width: `${share * 100}%`, height: '100%', backgroundColor: t.ink }} /></View>
                </RuleRow>
              );
            })}
            <InkButton solid label="Nộp toàn bài" disabled={!allSubmitted || action.isPending} onPress={() => setConfirm('exam')} style={styles.gap} />
            {!allSubmitted && <Txt size={12} color="soft">Cần nộp từng phần thi trước khi nộp toàn bài.</Txt>}
          </>
        )}
      </PaperScroll>
      <PaperSheet visible={confirm === 'exam'} onClose={() => setConfirm(null)} title="Nộp toàn bài?">
        <Txt color="soft">Sau khi nộp, bài sẽ được chấm và không thể sửa.</Txt>
        <View style={styles.confirm}>
          <InkButton label="Hủy" disabled={action.isPending} onPress={() => setConfirm(null)} style={styles.confirmButton} />
          <InkButton solid tone="shu" label="Nộp bài" disabled={action.isPending} onPress={() => action.mutate({ type: 'submit' })} style={styles.confirmButton} />
        </View>
      </PaperSheet>
    </PaperScreen>
  );
}

export function JlptHistoryScreen() {
  const router = useRouter();
  const query = useQuery({ queryKey: historyKey, queryFn: ({ signal }) => getJlptHistory(signal) });
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace('/practice')} backLabel="Luyện tập" />
      <PaperScroll>
        <Masthead kicker="履歴 · LỊCH SỬ" title="Lịch sử làm bài" />
        <LoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
        {query.data?.length === 0 && <Txt color="soft">Chưa có lượt thi.</Txt>}
        {!!query.data?.length && <Rule strong />}
        {query.data?.map((item) => {
          const done = item.status === 'SUBMITTED';
          return (
            <RuleRow key={item.attemptId} title={item.examTitle}
              meta={item.totalScaledScore != null ? `${item.totalScaledScore}${item.maxScaledScore ? `/${item.maxScaledScore}` : ''} điểm` : 'Chưa nộp bài'}
              accessibilityLabel={`${item.examTitle}, ${done ? 'xem kết quả' : 'tiếp tục làm bài'}`}
              onPress={() => router.push(done ? resultHref(item.attemptId) : attemptHref(item.attemptId))}
              right={<Txt size={13} weight="700" color="ai">{done ? 'Kết quả →' : 'Tiếp tục →'}</Txt>} />
          );
        })}
      </PaperScroll>
    </PaperScreen>
  );
}

export function JlptResultScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const id = parseRouteId(attemptId);
  const router = useRouter();
  const result = useQuery({
    queryKey: ['jlpt', 'result', id],
    queryFn: ({ signal }) => getJlptResult(id!, signal),
    enabled: id !== null,
  });
  const data = result.data;
  const review = (sectionId?: number) => router.push({ pathname: '/practice/jlpt/attempt/[attemptId]/review', params: sectionId ? { attemptId: id!, section: sectionId } : { attemptId: id! } });
  return (
    <PaperScreen>
      <ScreenBar onBack={() => router.replace('/practice/jlpt/history')} backLabel="Lịch sử" />
      <PaperScroll>
        <LoadState pending={id !== null && result.isPending} error={result.error} missing={!id} retry={() => void result.refetch()} />
        {data && (
          <>
            <Masthead kicker={`結果 · ${data.level}`} title={data.examTitle} />
            <ScoreHero result={data} />
            <View style={styles.sections}>
              <Txt size={12} weight="700" color="soft" style={styles.caps}>TỪNG PHẦN THI</Txt>
              <Rule strong />
              {data.sections.map((section, index) => <SectionRow key={section.sectionId} section={section} index={index} onPress={() => review(section.sectionId)} />)}
            </View>
          </>
        )}
      </PaperScroll>
      {data && <ResultActions onRetake={() => router.push({ pathname: '/practice/jlpt/exam/[examId]', params: { examId: data.examId } })} onReview={() => review()} />}
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: 24 },
  caps: { letterSpacing: 1.6, marginTop: 28, marginBottom: 8 },
  sections: { gap: 0 },
  barRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  submit: { minHeight: 40, paddingHorizontal: 14 },
  examBody: { gap: 22, paddingTop: 6 },
  audio: { gap: 6 },
  line: { height: 4, borderRadius: 1, overflow: 'hidden', marginTop: 8 },
  confirm: { flexDirection: 'row', gap: 10, marginTop: 8 },
  confirmButton: { flex: 1 },
});
