import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { jlptLevels, parseLevel } from '@/features/practice/components/jlpt-practice-screens';
import { JlptButton, JlptScreen, JlptScroll, LoadState, PageTitle, ProgressTrack, ScreenBar, Txt } from '@/features/practice/components/jlpt-ui';
import { useExamGeneration } from '@/features/practice/hooks/use-exam-generation';
import type { JlptExamJob } from '@/features/practice/services/jlpt-service';
import { useJlptTheme } from '@/features/practice/theme/jlpt-theme';

/** Writes a mock exam with AI. The server does the work, so this screen starts the job and follows it. */
export function JlptCreateExamScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ level?: string }>();
  const [level, setLevel] = useState<string>(parseLevel(params.level ?? '') ?? 'N4');
  const user = useCurrentUser();
  const allowed = user.data?.role === 'ADMIN' || user.data?.role === 'LECTURER';
  // Only lecturers can open the review pages, where they can also withdraw the exam.
  const canReview = user.data?.role === 'LECTURER';
  const generation = useExamGeneration();

  return (
    <JlptScreen>
      <ScreenBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/practice'))} backLabel="Luyện thi" />
      <JlptScroll>
        <PageTitle kicker="TẠO ĐỀ BẰNG AI" title="Tạo đề JLPT"
          note="AI soạn phần Từ vựng và Ngữ pháp・Đọc hiểu. Tạo xong là học viên thấy đề và làm được ngay." />
        <LoadState pending={user.isPending} error={user.data ? undefined : user.error} retry={() => void user.refetch()} />
        {user.data && !allowed && <Txt color="soft">Chỉ tài khoản admin hoặc giảng viên tạo được đề bằng AI.</Txt>}
        {allowed && (!generation.active ? (
          <View style={styles.block}>
            <Txt weight="700">Cấp độ</Txt>
            <LevelPicker level={level} onSelect={setLevel} disabled={generation.starting} />
            {generation.startError && <Notice tone="bad" text={generation.startError} />}
            <JlptButton solid label={generation.starting ? 'Đang bắt đầu…' : `Tạo đề ${level}`} disabled={generation.starting}
              onPress={() => generation.start(level)} />
          </View>
        ) : (
          <JobStatus job={generation.job} gone={generation.gone} offline={generation.offline} onReset={generation.reset}
            onOpen={(examId) => router.push({ pathname: '/practice/jlpt/exam/[examId]', params: { examId } })}
            onReview={canReview ? (examId) => router.push(`/account/review/${examId}` as Href) : undefined} />
        ))}
      </JlptScroll>
    </JlptScreen>
  );
}

function LevelPicker({ level, onSelect, disabled }: { level: string; onSelect: (level: string) => void; disabled: boolean }) {
  const t = useJlptTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cấp độ JLPT" style={styles.levels}>
      {jlptLevels.map((item) => {
        const checked = item === level;
        return (
          <Pressable key={item} accessibilityRole="radio" accessibilityLabel={item} accessibilityState={{ checked, disabled }}
            disabled={disabled} onPress={() => onSelect(item)}
            style={[styles.level, { backgroundColor: checked ? t.accent : t.surface, borderColor: checked ? t.accent : t.rule }]}>
            <Txt size={16} weight="800" color={checked ? 'onAccent' : 'ink'}>{item}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function JobStatus({ job, gone, offline, onReset, onOpen, onReview }: {
  job?: JlptExamJob; gone: boolean; offline: boolean; onReset: () => void; onOpen: (examId: number) => void; onReview?: (examId: number) => void;
}) {
  const t = useJlptTheme();
  if (gone) {
    return (
      <View style={styles.block}>
        <Notice tone="bad" text="Không còn thấy lượt tạo đề này trên máy chủ. Hãy tạo lại." />
        <JlptButton label="Tạo lại" onPress={onReset} />
      </View>
    );
  }
  if (!job || job.state === 'RUNNING') {
    return (
      <View style={[styles.panel, { backgroundColor: t.surface, borderColor: t.rule }]}>
        <Txt weight="700">{job ? `Đang tạo đề ${job.level}` : 'Đang bắt đầu…'}</Txt>
        <ProgressTrack value={job?.done ?? 0} max={job?.total ?? 0} label="Tiến độ tạo đề" />
        {job && <Txt size={14} accessibilityLiveRegion="polite">{`${job.step} · ${job.done}/${job.total}`}</Txt>}
        <Txt size={13} color="soft">
          {offline ? 'Mất kết nối, đang thử lại…' : 'Bạn có thể rời màn hình này, máy chủ vẫn tạo tiếp.'}
        </Txt>
      </View>
    );
  }
  if (job.state === 'FAILED') {
    return (
      <View style={styles.block}>
        <Notice tone="bad" text={job.error ?? 'Không tạo được đề.'} />
        <JlptButton label="Thử lại" onPress={onReset} />
      </View>
    );
  }
  const { examId } = job;
  return (
    <View style={styles.block}>
      <Notice tone="good" text={`Đã tạo đề ${job.level} gồm ${job.questions} câu. Học viên đã thấy đề này.`} />
      {examId ? <JlptButton solid label="Làm bài ngay" onPress={() => onOpen(examId)} /> : null}
      {examId && onReview ? <JlptButton label="Xem lại đề" onPress={() => onReview(examId)} /> : null}
      <JlptButton label="Tạo đề khác" onPress={onReset} />
    </View>
  );
}

function Notice({ tone, text }: { tone: 'good' | 'bad'; text: string }) {
  const t = useJlptTheme();
  return (
    <View style={[styles.notice, { backgroundColor: tone === 'good' ? t.goodSurface : t.badSurface }]}>
      <Txt color={tone} weight="600" accessibilityLiveRegion="polite">{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 14 },
  levels: { flexDirection: 'row', gap: 8 },
  level: { flex: 1, minHeight: 50, borderWidth: 1.5, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  panel: { gap: 12, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  notice: { borderRadius: 16, padding: 14 },
});
