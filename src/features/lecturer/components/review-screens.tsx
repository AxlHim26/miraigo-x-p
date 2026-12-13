import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stripRuby } from '@/features/practice/utils/ruby';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { getMediaUrl, LearnerLoadState, VOICE_CREDIT } from '@/components/ui/learner-detail';
import { studySymbol } from '@/components/ui/study-icon';
import { StudyAudio } from '@/components/ui/study-audio';
import { StudyLinkRow } from '@/components/ui/study-navigation';
import { StudyActionButton, StudyPanel, StudyScreen, StudyText, useStudyColors } from '@/components/ui/study-screen';
import {
  getReviewExam,
  getReviewExams,
  reviewExamsKey,
  reviewStatusNames,
  submitReview,
  type ReviewDetail,
} from '@/features/lecturer/services/review-service';
import { parseRouteId } from '@/shared/utils/route-id';

const examIcon = studySymbol('doc.text', 'description');

export function ExamReviewListScreen() {
  const router = useRouter();
  const exams = useQuery({ queryKey: reviewExamsKey, queryFn: ({ signal }) => getReviewExams(signal) });
  const waiting = exams.data?.filter((exam) => exam.reviewStatus === 'PENDING').length ?? 0;

  return (
    <StudyScreen title="Duyệt đề thi" back="/account" subtitle={exams.data ? `${waiting} đề đang chờ duyệt` : undefined}>
      <LearnerLoadState pending={exams.isPending} error={exams.error} retry={() => void exams.refetch()} />
      {exams.data?.length === 0 && <StudyText>Chưa có đề thi nào có nội dung để duyệt.</StudyText>}
      {exams.data?.map((exam) => (
        <StudyLinkRow key={exam.id} icon={examIcon} title={exam.title}
          subtitle={`${exam.level} · ${exam.questionCount} câu · ${reviewStatusNames[exam.reviewStatus]}`}
          onPress={() => router.push(`/account/review/${exam.id}` as Href)} />
      ))}
    </StudyScreen>
  );
}

export function ExamReviewScreen() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const id = parseRouteId(examId);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const query = useQuery({
    queryKey: [...reviewExamsKey, id],
    queryFn: ({ signal }) => getReviewExam(id!, signal),
    enabled: id !== null,
  });
  const review = useMutation({
    mutationFn: (decision: 'APPROVED' | 'REJECTED') => submitReview(id!, decision, comment),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: reviewExamsKey });
      router.dismissTo('/account/review' as Href);
    },
  });

  return (
    <StudyScreen title={query.data?.exam.title ?? 'Duyệt đề thi'} back={'/account/review' as Href}>
      <LearnerLoadState pending={id !== null && query.isPending} error={query.error} missing={id === null}
        retry={() => void query.refetch()} />
      {query.data && (
        <>
          <Decision exam={query.data.exam} />
          {query.data.sections.map((section) => <Section key={section.id} section={section} />)}
          <StudyText heading>Kết luận</StudyText>
          <CommentField value={comment} onChange={setComment} />
          {review.isError && <StudyText>Chưa gửi được kết luận. Hãy thử lại.</StudyText>}
          <StudyActionButton label="Duyệt đề này" disabled={review.isPending} onPress={() => review.mutate('APPROVED')} />
          <StudyActionButton secondary label="Từ chối (cần nhận xét)" disabled={review.isPending || !comment.trim()}
            onPress={() => review.mutate('REJECTED')} />
        </>
      )}
    </StudyScreen>
  );
}

function Decision({ exam }: { exam: ReviewDetail['exam'] }) {
  return (
    <StudyPanel>
      <StudyText heading>{reviewStatusNames[exam.reviewStatus]}</StudyText>
      <StudyText>{`${exam.level} · ${exam.questionCount} câu`}{exam.reviewedBy ? ` · bởi ${exam.reviewedBy}` : ''}</StudyText>
      {!!exam.reviewComment && <StudyText>{`Nhận xét: ${exam.reviewComment}`}</StudyText>}
    </StudyPanel>
  );
}

function Section({ section }: { section: ReviewDetail['sections'][number] }) {
  return (
    <>
      <StudyText heading>{section.title}</StudyText>
      {section.questions.map((question) => <Question key={question.id} question={question} />)}
    </>
  );
}

/** One question with its answer key marked, as the reviewer checks it. */
function Question({ question }: { question: ReviewDetail['sections'][number]['questions'][number] }) {
  const colors = useStudyColors();
  const audio = getMediaUrl(question.audioUrl);
  return (
    <StudyPanel>
      {audio && <><StudyAudio url={audio} /><Text style={[styles.passage, { color: colors.text }]}>{VOICE_CREDIT}</Text></>}
      {!!question.passageText && <Text style={[styles.passage, { color: colors.text }]}>{stripRuby(question.passageText)}</Text>}
      <Text style={[styles.prompt, { color: colors.title }]}>{`Câu ${question.number}. ${stripRuby(question.prompt)}`}</Text>
      {question.options.map((option) => {
        const correct = option.key === question.correctOptionKey;
        return (
          <View key={option.key} style={[styles.option, { borderColor: colors.border }, correct && styles.correct]}>
            <Text style={[styles.optionText, { color: correct ? '#FFFFFF' : colors.text }]}>
              {`${option.key}. ${stripRuby(option.text)}${correct ? '  ✓ đáp án' : ''}`}
            </Text>
          </View>
        );
      })}
      {!question.correctOptionKey && <StudyText>Câu này chưa có đáp án.</StudyText>}
      {!!question.explanation && <StudyText>{question.explanation}</StudyText>}
    </StudyPanel>
  );
}

function CommentField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const colors = useStudyColors();
  return (
    <TextInput accessibilityLabel="Nhận xét của giảng viên" placeholder="Nhận xét (bắt buộc khi từ chối)"
      placeholderTextColor={colors.secondary} value={value} onChangeText={onChange} multiline maxLength={2000}
      style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} />
  );
}

const styles = StyleSheet.create({
  passage: { fontSize: 15, lineHeight: 23, marginBottom: 8 },
  prompt: { fontSize: 16, fontWeight: '700', lineHeight: 24, marginBottom: 8 },
  option: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6 },
  correct: { backgroundColor: '#2E8B57', borderColor: '#2E8B57' },
  optionText: { fontSize: 15 },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, minHeight: 96, textAlignVertical: 'top', fontSize: 15 },
});
