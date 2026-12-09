import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { getMediaUrl, LearnerBack, VOICE_CREDIT, LearnerLoadState } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerControl, LearnerHeading, LearnerPanel, LearnerSectionHeading } from '@/components/ui/learner-glass';
import { StudyAudio } from '@/components/ui/study-audio';
import { RubyText, TextTools } from '@/features/practice/components/ruby-text';
import { ResultActions, ScoreHero, SectionRow, SubmitSummary } from '@/features/practice/components/jlpt-result-parts';
import { BottomSheet, ExamBar, ExamBottomBar, ExamSubBar, OptionCard, PassageCard, ProgressBar, QuestionPalette, SubmitButton, TimerPill } from '@/features/practice/components/jlpt-exam-parts';
import { getJlptAttempt, getJlptExam, getJlptHistory, getJlptResult, saveJlptAnswer, startJlptAttempt, submitJlptAttempt, updateJlptSection } from '@/features/practice/services/jlpt-service';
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
    <LearnerCanvas>
      <LearnerBack href="/practice" label="JLPT Dojo" />
      <LearnerLoadState pending={id !== null && exam.isPending} error={exam.error} missing={!id} retry={() => void exam.refetch()} />
      {exam.data && (
        <>
          <LearnerHeading eyebrow={exam.data.level} title={exam.data.title} description={`${exam.data.totalDurationMinutes} phút · ${exam.data.sections.length} phần thi`} />
          {exam.data.sections.map((section) => (
            <LearnerPanel key={section.id}>
              <ThemedText type="smallBold">{section.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">{section.durationMinutes} phút · {section.questions.length} câu</ThemedText>
            </LearnerPanel>
          ))}
          {start.isError && <ThemedText accessibilityLiveRegion="polite">Chưa mở được lượt thi. Hãy thử lại.</ThemedText>}
          {exam.data.sections.length > 0 && (
            <LearnerControl label="Bắt đầu hoặc tiếp tục bài thi" tone="accent" disabled={start.isPending} onPress={() => start.mutate(exam.data.id)} style={styles.action} />
          )}
        </>
      )}
    </LearnerCanvas>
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
    <View style={styles.fill}>
      <ExamBar title="Bài thi JLPT" backLabel="Thoát" onBack={() => router.replace('/practice/jlpt/history')} />
      <LearnerCanvas>
        <LearnerLoadState pending={id !== null && (session.isPending || Boolean(session.data && exam.isPending))} error={session.error ?? exam.error} missing={!id} retry={() => void session.refetch()} />
      </LearnerCanvas>
    </View>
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

  const answeredCount = (items: { id: number }[]) => items.filter((q) => session.answers.some((a) => a.questionId === q.id && a.selectedOptionKey)).length;
  const exitToList = () => { setSectionId(null); setConfirm(null); setSheet(false); };

  if (open && left > 0 && section && !sectionSubmitted) {
    const total = section.questions.length;
    const answered = answeredCount(section.questions);
    const markKey = question ? `${question.id}:` : '';
    return (
      <View style={styles.fill}>
        <ExamBar title={`${exam.title} • ${section.title}`} badge={exam.level} backLabel="Thoát" backHint="Về danh sách phần thi, đồng hồ vẫn chạy" onBack={exitToList}>
          <TimerPill sectionLeft={sectionLeft} left={left} />
          <SubmitButton label="Nộp phần" disabled={action.isPending} onPress={() => setConfirm('section')} />
        </ExamBar>
        <ExamSubBar sectionTitle={section.title} index={questionIndex} total={total} answered={answered} flagged={section.questions.filter((q) => flagged[q.id]).length} />
        <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {action.isError && <ThemedText accessibilityLiveRegion="polite">Không cập nhật được bài thi. Kiểm tra kết nối và thử lại.</ThemedText>}
          {question ? (
            <>
              {question.passageText ? <PassageCard text={question.passageText} /> : <TextTools />}
              <View style={styles.stem}>
                <ThemedText type="smallBold" style={styles.stemNo}>問 {question.questionNumber ?? questionIndex + 1}</ThemedText>
                <View style={styles.stemText}><RubyText text={question.prompt} style={styles.prompt} /></View>
              </View>
              {audio && <><StudyAudio url={audio} /><ThemedText type="small" themeColor="textSecondary">{VOICE_CREDIT}</ThemedText></>}
              <View accessibilityRole="radiogroup" style={styles.options}>
                {question.options.map((option) => (
                  <OptionCard key={option.key} optionKey={option.key} text={option.text} selected={currentAnswer === option.key}
                    struck={Boolean(struck[`${markKey}${option.key}`])}
                    onLongPress={() => setStruck((old) => ({ ...old, [`${markKey}${option.key}`]: !old[`${markKey}${option.key}`] }))}
                    disabled={action.isPending || sectionLeft === 0 || confirm !== null}
                    onPress={() => action.mutate({ type: 'answer', questionId: question.id, selectedOptionKey: option.key })} />
                ))}
              </View>
              <ThemedText type="small" themeColor="textSecondary">💡 Gợi ý: Chạm giữ để gạch bỏ đáp án (Loại trừ)</ThemedText>
            </>
          ) : <ThemedText>Phần này chưa có câu hỏi.</ThemedText>}
        </ScrollView>
        <ExamBottomBar canPrev={questionIndex > 0} canNext={questionIndex < total - 1} disabled={action.isPending}
          onPrev={() => setQuestionIndex((i) => i - 1)} onNext={() => setQuestionIndex((i) => i + 1)}
          flagged={Boolean(question && flagged[question.id])} onFlag={() => question && setFlagged((old) => ({ ...old, [question.id]: !old[question.id] }))}
          position={`${questionIndex + 1}/${total}`} onList={() => setSheet(true)} />
        <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Danh sách câu hỏi">
          <QuestionPalette current={questionIndex} onSelect={(index) => { setQuestionIndex(index); setSheet(false); }}
            answered={section.questions.map((item) => session.answers.some((a) => a.questionId === item.id && Boolean(a.selectedOptionKey)))}
            flagged={section.questions.map((item) => Boolean(flagged[item.id]))} />
          <ThemedText type="small" themeColor="textSecondary">Ô xanh: đã chọn đáp án · Chấm đỏ: đã đánh dấu · Viền vàng: câu đang xem</ThemedText>
        </BottomSheet>
        <BottomSheet visible={confirm === 'section'} onClose={() => setConfirm(null)} title="Nộp phần thi?">
          <SubmitSummary total={total} answered={answered} />
          <Confirm label="Nộp phần này" pending={action.isPending} onCancel={() => setConfirm(null)} onSubmit={() => action.mutate({ type: 'close', sectionId: section.id })} />
        </BottomSheet>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <ExamBar title={exam.title} badge={exam.level} backLabel="Thoát" onBack={() => router.replace('/practice/jlpt/history')}>
        {open && left > 0 && <TimerPill left={left} />}
      </ExamBar>
      <LearnerCanvas>
        {action.isError && <ThemedText accessibilityLiveRegion="polite">Không cập nhật được bài thi. Kiểm tra kết nối và thử lại.</ThemedText>}
        {!open ? (
          <LearnerControl label="Xem kết quả" tone="accent" onPress={() => router.replace(resultHref(id))} style={styles.action} />
        ) : left === 0 ? (
          <LearnerControl label="Xem kết quả khi hết giờ" onPress={() => router.replace(resultHref(id))} style={styles.action} />
        ) : (
          <>
            <LearnerSectionHeading title="Các phần thi" />
            {exam.sections.map((item) => {
              const status = session.sectionAttempts?.find((attempt) => attempt.sectionId === item.id)?.sectionStatus;
              const done = answeredCount(item.questions);
              return (
                <LearnerPanel key={item.id}>
                  <ThemedText type="smallBold">{item.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{item.durationMinutes} phút · {done} / {item.questions.length} câu đã chọn</ThemedText>
                  <ProgressBar label={`${item.title}: đã chọn đáp án`} max={item.questions.length} value={done} />
                  {status === 'SUBMITTED'
                    ? <ThemedText type="small">Đã nộp</ThemedText>
                    : <LearnerControl label={status ? 'Tiếp tục phần thi' : 'Bắt đầu phần thi'} disabled={action.isPending || confirm !== null} onPress={() => action.mutate({ type: 'start', sectionId: item.id })} style={styles.action} />}
                </LearnerPanel>
              );
            })}
            {confirm === 'exam'
              ? <Confirm label="Xác nhận nộp toàn bài" pending={action.isPending} onCancel={() => setConfirm(null)} onSubmit={() => action.mutate({ type: 'submit' })} />
              : <LearnerControl label="Nộp toàn bài" disabled={!allSubmitted || action.isPending} tone="accent" onPress={() => setConfirm('exam')} style={styles.action} />}
          </>
        )}
      </LearnerCanvas>
    </View>
  );
}

function Confirm({ label, pending, onSubmit, onCancel }: { label: string; pending: boolean; onSubmit: () => void; onCancel: () => void }) {
  return (
    <View style={styles.controls}>
      <LearnerControl label="Hủy" disabled={pending} onPress={onCancel} />
      <LearnerControl label={label} tone="danger" disabled={pending} onPress={onSubmit} />
    </View>
  );
}

export function JlptHistoryScreen() {
  const router = useRouter();
  const query = useQuery({ queryKey: historyKey, queryFn: ({ signal }) => getJlptHistory(signal) });
  return (
    <LearnerCanvas>
      <LearnerBack href="/practice" label="JLPT Dojo" />
      <LearnerHeading title="Lịch sử làm bài" />
      <LearnerLoadState pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {query.data?.length === 0 && <LearnerPanel><ThemedText>Chưa có lượt thi.</ThemedText></LearnerPanel>}
      {query.data?.map((item) => (
        <LearnerPanel key={item.attemptId}>
          <ThemedText type="smallBold">{item.examTitle}</ThemedText>
          {item.totalScaledScore != null && (
            <ThemedText>{item.maxScaledScore ? `${item.totalScaledScore}/${item.maxScaledScore}` : item.totalScaledScore} điểm</ThemedText>
          )}
          <LearnerControl
            label={item.status === 'SUBMITTED' ? 'Xem kết quả' : 'Tiếp tục làm bài'}
            onPress={() => router.push(item.status === 'SUBMITTED' ? resultHref(item.attemptId) : attemptHref(item.attemptId))}
            style={styles.action}
          />
        </LearnerPanel>
      ))}
    </LearnerCanvas>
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
    <View style={styles.fill}>
      <ExamBar glyph="◀" backLabel="Lịch sử" backHint="Về lịch sử làm bài" onBack={() => router.replace('/practice/jlpt/history')} title={data ? `Kết quả ${data.examTitle}` : 'Kết quả JLPT'} badge={data?.level} />
      <LearnerCanvas>
        <LearnerLoadState pending={id !== null && result.isPending} error={result.error} missing={!id} retry={() => void result.refetch()} />
        {data && (
          <>
            <ScoreHero result={data} />
            <LearnerSectionHeading title="Chi tiết từng phần thi" />
            {data.sections.map((section) => <SectionRow key={section.sectionId} section={section} onPress={() => review(section.sectionId)} />)}
          </>
        )}
      </LearnerCanvas>
      {data && <ResultActions onRetake={() => router.push({ pathname: '/practice/jlpt/exam/[examId]', params: { examId: data.examId } })} onReview={() => review()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignSelf: 'flex-start', maxWidth: '100%' },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fill: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  stem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stemNo: { color: '#2563EB', fontSize: 20, lineHeight: 36 },
  stemText: { flex: 1, minWidth: 0 },
  prompt: { fontSize: 18, lineHeight: 36, fontWeight: '600' },
  options: { gap: 10 },
});
