import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { CozyScene } from '@/components/ui/cozy-scene';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { Mascot } from '@/components/ui/mascot';
import { StudyIcon } from '@/components/ui/study-icon';
import { studyColors, type StudyColors } from '@/constants/study-colors';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { useLearnerProfile } from '@/features/auth/profile/use-learner-profile';
import { useCourseLearning } from '@/features/courses/hooks/use-course-learning';
import { useResumeLesson } from '@/features/courses/hooks/use-resume-lesson';
import { orderedLessons } from '@/features/courses/utils/course-outline';
import { Rise, Tap } from '@/features/home/components/home-ui';
import { LeaderboardCard } from '@/features/home/components/leaderboard-card';
import { dailyExercises, homeSymbols, shortcuts } from '@/features/home/data/home-study';
import { useDailyStudy } from '@/features/home/hooks/use-daily-study';
import { useHomeData } from '@/features/home/hooks/use-home-data';
import { useXpSummary } from '@/features/home/hooks/use-xp-summary';
import { RecentVideos } from '@/features/youtube/components/recent-videos';
import { useVocabularyProgress } from '@/features/vocabulary/hooks/use-vocabulary-data';

function cardStyle(colors: StudyColors) {
  return { backgroundColor: colors.surface, boxShadow: `0px 8px 22px ${colors.shadow}` };
}

/** A progress ring with a short label in the middle. */
function Donut({ value, label, color, track, ink }: { value: number; label: string; color: string; track: string; ink: string }) {
  const size = 54;
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  return (
    <View accessible={false} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={6} />
        <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, value)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <View pointerEvents="none" style={styles.donutLabel}><Text style={[styles.donutText, { color: ink }]}>{label}</Text></View>
    </View>
  );
}

const taskTitle: Record<string, string> = { LEARN_WORDS: 'Từ mới', JLPT_ATTEMPT: 'JLPT' };

/**
 * The cozy home: a scene with the greeting and Mầm, then the one thing to review, the course to continue and
 * today's rings. Skills, the weekly ranking and recent videos follow below.
 */
export function HomeDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dark } = useLearnerPalette();
  const colors = studyColors[dark ? 'dark' : 'light'];
  const { width, fontScale } = useWindowDimensions();
  const columns = fontScale > 1.3 || width < 350 ? 2 : 4;
  const rows = Array.from({ length: shortcuts.length / columns }, (_, index) => shortcuts.slice(index * columns, (index + 1) * columns));
  const user = useCurrentUser().data;
  const courses = useHomeData().data;
  const recent = useResumeLesson();
  const study = useDailyStudy();
  const xp = useXpSummary().data;
  const { stats } = useVocabularyProgress();
  const [showPlan, setShowPlan] = useState(false);

  const savedCourse = courses?.find((course) => course.id === recent?.courseId);
  const course = savedCourse ?? courses?.[0];
  const lessons = course ? orderedLessons(course) : [];
  const position = savedCourse ? lessons.findIndex(({ lesson }) => lesson.id === recent?.lessonId) + 1 : 0;
  const learning = useCourseLearning(course?.id ?? 0);
  const displayName = useLearnerProfile().data.displayName || user?.username;
  const completed = lessons.filter(({ lesson }) => learning.completed.includes(lesson.id)).length;
  const progress = lessons.length ? Math.round(completed / lessons.length * 100) : 0;
  const resume = recent && (!courses || position > 0) ? recent : null;
  const nextHref: Href = resume
    ? { pathname: '/courses/[courseId]/lessons/[lessonId]', params: { courseId: resume.courseId, lessonId: resume.lessonId } }
    : course ? { pathname: '/courses/[courseId]', params: { courseId: course.id } } : '/courses';
  const card = cardStyle(colors);
  const review = xp?.tasks.find((task) => task.code === 'REVIEW_WORDS');
  const due = stats.data?.dueForReview;
  const rings = xp ? [
    { key: 'level', title: `Cấp ${xp.level}`, detail: `${xp.xpInLevel}/${xp.xpPerLevel} XP`, value: xp.xpInLevel / xp.xpPerLevel, label: `${xp.level}`, color: colors.icon, href: '/progress' as Href },
    ...xp.tasks.filter((task) => task.code !== 'REVIEW_WORDS').map((task) => ({
      key: task.code, title: taskTitle[task.code] ?? task.title, detail: task.done ? 'Đã xong' : `${task.progress}/${task.target}`,
      value: task.progress / task.target, label: task.done ? '✓' : `${task.progress}/${task.target}`,
      color: task.code === 'LEARN_WORDS' ? '#6E9BD1' : colors.green, href: (task.code === 'JLPT_ATTEMPT' ? '/practice' : '/vocabulary') as Href,
    })),
  ] : [];
  const initial = (displayName ?? 'M').trim().charAt(0).toUpperCase();

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: colors.background }} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <CozyScene colors={colors} />
        <View style={styles.mascot}><Mascot size={112} pose="wave" /></View>
        <View style={[styles.topRow, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <View style={styles.badges}>
            <View accessible={false} style={[styles.avatar, { backgroundColor: colors.pink, borderColor: colors.surface }]}><Text style={[styles.avatarText, { color: colors.title }]}>{initial}</Text></View>
            {xp && <View style={[styles.pill, { backgroundColor: colors.peach }]}><Text style={[styles.pillText, { color: colors.title }]}>{`Cấp ${xp.level}`}</Text></View>}
          </View>
          <View style={styles.badges}>
            <View accessible accessibilityLabel={study.available ? `Chuỗi ${study.streak} ngày học liên tiếp` : 'Chuỗi ngày học'} style={[styles.pill, styles.streak, { backgroundColor: colors.peach }]}>
              <StudyIcon name={homeSymbols.flame} color="#E7743F" size={18} />
              <Text style={[styles.pillText, { color: colors.title }]}>{study.available ? study.streak : '–'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Nhắc học hôm nay" onPress={() => setShowPlan(true)}
              style={({ pressed }) => [styles.round, { backgroundColor: colors.peach }, pressed && styles.pressed]}>
              <StudyIcon name={homeSymbols.bell} color={colors.title} size={22} />
              {study.available && study.completed.length < dailyExercises.length && <View style={[styles.dot, { backgroundColor: colors.icon }]} />}
            </Pressable>
          </View>
        </View>
        <View style={styles.greeting}>
          <Text accessibilityRole="header" numberOfLines={2} style={[styles.hello, { color: colors.title }]}>{displayName ? `Chào ${displayName}!` : 'Chào bạn!'}</Text>
          <Text style={[styles.helloSub, { color: colors.secondary }]}>Hôm nay học gì nào?</Text>
        </View>
      </View>

      <View style={styles.page}>
        <Rise index={0}>
          <Tap accessibilityRole="link" accessibilityLabel={review ? `Từ vựng cần ôn, ${review.progress} trên ${review.target} từ` : 'Ôn từ vựng'}
            onPress={() => router.navigate('/vocabulary/review')} style={[styles.review, card]}>
            <View style={styles.reviewTop}>
              <Text style={[styles.reviewTitle, { color: colors.title }]}>Từ vựng cần ôn</Text>
              <View style={[styles.play, { backgroundColor: colors.sage }]}><StudyIcon name={homeSymbols.video} color={dark ? colors.title : '#4A3329'} size={18} /></View>
            </View>
            <Text style={[styles.reviewCount, { color: colors.title }]}>
              {review ? review.progress : due ?? '–'}
              <Text style={[styles.reviewUnit, { color: colors.secondary }]}>{review ? ` / ${review.target} từ · +${review.rewardXp} XP` : ' từ đến hạn'}</Text>
            </Text>
            <View style={[styles.bar, { backgroundColor: colors.track }]}>
              <View style={[styles.barFill, { backgroundColor: colors.pink === '#F8C5BD' ? '#F2A28F' : colors.icon, width: `${review ? Math.min(100, review.progress / review.target * 100) : 0}%` }]} />
            </View>
          </Tap>
        </Rise>

        <Rise index={1}>
          <View style={styles.divider}>
            <View style={[styles.line, { backgroundColor: colors.divider }]} />
            <Text style={[styles.dividerText, { color: colors.secondary }]}>Khu luyện tập</Text>
            <View style={[styles.line, { backgroundColor: colors.divider }]} />
          </View>
          <Tap accessibilityRole="link" accessibilityLabel={resume ? `Tiếp tục ${resume.title}` : course?.name ?? 'Xem khóa học'}
            onPress={() => router.navigate(nextHref)} style={[styles.course, card]}>
            <View accessible={false} style={[styles.thumb, { backgroundColor: colors.skyBlue }]}>
              <CozyScene colors={colors} />
              <View style={styles.thumbMascot}><Mascot size={64} pose="read" bob={false} /></View>
            </View>
            <View style={styles.courseCopy}>
              <Text numberOfLines={2} style={[styles.courseTitle, { color: colors.title }]}>{course?.name ?? 'Khóa học'}</Text>
              <Text style={[styles.courseSub, { color: colors.secondary }]}>{learning.ready && lessons.length ? `Đã học ${completed}/${lessons.length} bài · ${progress}%` : resume?.title ?? 'Xem lộ trình học'}</Text>
              <View style={[styles.go, { backgroundColor: colors.sage }]}><Text style={[styles.goText, { color: dark ? colors.title : '#4A3329' }]}>{resume ? 'Học tiếp' : 'Vào học'}</Text></View>
            </View>
          </Tap>
        </Rise>

        {rings.length > 0 && (
          <Rise index={2}>
            <Text accessibilityRole="header" style={[styles.section, { color: colors.title }]}>Tiến độ hôm nay</Text>
            <View style={styles.rings}>
              {rings.map((ring) => (
                <Tap key={ring.key} accessibilityRole="link" accessibilityLabel={`${ring.title}, ${ring.detail}`} onPress={() => router.navigate(ring.href)} wrapStyle={styles.flex} style={[styles.ring, card]}>
                  <Donut value={ring.value} label={ring.label} color={ring.color} track={colors.track} ink={colors.title} />
                  <Text style={[styles.ringTitle, { color: colors.title }]}>{ring.title}</Text>
                  <Text style={[styles.ringDetail, { color: colors.secondary }]}>{ring.detail}</Text>
                </Tap>
              ))}
            </View>
          </Rise>
        )}

        <Rise index={3}>
          <Text accessibilityRole="header" style={[styles.section, { color: colors.title }]}>Học theo kỹ năng</Text>
          <View style={styles.shortcuts}>
            {rows.map((row) => (
              <View key={row[0].title} style={styles.row}>
                {row.map((shortcut) => (
                  <Tap key={shortcut.title} accessibilityRole="link" onPress={() => router.navigate(shortcut.href)} wrapStyle={styles.flex} style={[styles.shortcut, card]}>
                    <StudyIcon name={shortcut.glyph} color={colors.icon} size={25} />
                    <Text style={[styles.shortcutLabel, { color: colors.text }]}>{shortcut.title}</Text>
                  </Tap>
                ))}
              </View>
            ))}
          </View>
        </Rise>

        <LeaderboardCard colors={colors} />
        <RecentVideos />
      </View>

      <Modal visible={showPlan} transparent animationType="fade" onRequestClose={() => setShowPlan(false)}>
        <SafeAreaView style={styles.modal}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setShowPlan(false)} />
          <View accessibilityViewIsModal style={[styles.plan, { backgroundColor: colors.background }]}>
            <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.title }]}>Bài luyện tập hôm nay</Text>
            {dailyExercises.map((exercise) => {
              const checked = study.completed.includes(exercise.id);
              const disabled = !study.available || study.saving;
              return (
                <View key={exercise.id} style={[styles.planRow, { borderBottomColor: colors.divider }]}>
                  <Pressable accessibilityRole="link" style={styles.planLink} onPress={() => {
                    setShowPlan(false);
                    router.navigate(exercise.href);
                  }}>
                    <StudyIcon name={exercise.glyph} color={colors.icon} size={20} />
                    <Text style={[styles.planLabel, { color: colors.text }]}>{exercise.title} · {exercise.detail}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="checkbox" accessibilityLabel={`Hoàn thành ${exercise.title.toLowerCase()}`}
                    accessibilityState={{ checked, disabled }} disabled={disabled} style={styles.checkTarget} onPress={() => study.toggle(exercise.id)}>
                    <View style={[styles.check, { borderColor: checked ? colors.green : colors.secondary, backgroundColor: checked ? colors.green : 'transparent' }]}>
                      {checked && <StudyIcon name={homeSymbols.check} color={dark ? '#07281F' : '#FFFFFF'} size={13} />}
                    </View>
                  </Pressable>
                </View>
              );
            })}
            {study.readError && <Pressable accessibilityRole="button" onPress={() => void study.retryRead()}><Text style={{ color: colors.blue }}>Tải lại dấu hoàn thành</Text></Pressable>}
            {study.saveError && <Text accessibilityLiveRegion="polite" style={{ color: colors.secondary }}>Chưa lưu được thay đổi.</Text>}
            <Pressable accessibilityRole="button" onPress={() => setShowPlan(false)} style={styles.close}><Text style={{ color: colors.blue }}>Đóng</Text></Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { height: 300, overflow: 'hidden' },
  mascot: { position: 'absolute', right: 16, bottom: 64 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800' },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 15, fontWeight: '800' },
  streak: { flexDirection: 'row', gap: 6, minHeight: 44, borderRadius: 22 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5 },
  greeting: { position: 'absolute', left: 22, top: 124, width: '58%', gap: 2 },
  hello: { fontSize: 28, lineHeight: 33, fontWeight: '800', letterSpacing: -0.4 },
  helloSub: { fontSize: 14, fontWeight: '600' },
  page: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 110, gap: 14, marginTop: -58 },
  review: { padding: 18, borderRadius: 26, gap: 4 },
  reviewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewTitle: { fontSize: 20, fontWeight: '800' },
  play: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  reviewCount: { fontSize: 30, fontWeight: '800' },
  reviewUnit: { fontSize: 14, fontWeight: '700' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  barFill: { height: '100%', borderRadius: 4 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 15, fontWeight: '700' },
  course: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 26 },
  thumb: { width: 96, height: 96, borderRadius: 20, overflow: 'hidden' },
  thumbMascot: { position: 'absolute', left: 16, bottom: 8 },
  courseCopy: { flex: 1, minWidth: 0, gap: 3 },
  courseTitle: { fontSize: 17, lineHeight: 22, fontWeight: '800' },
  courseSub: { fontSize: 12.5, fontWeight: '600' },
  go: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 20, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  goText: { fontSize: 15, fontWeight: '800' },
  section: { fontSize: 20, fontWeight: '800', marginBottom: 10 },
  flex: { flex: 1, minWidth: 0 },
  rings: { flexDirection: 'row', gap: 10 },
  ring: { alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 6, borderRadius: 22 },
  donutLabel: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  donutText: { fontSize: 12, fontWeight: '800' },
  ringTitle: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  ringDetail: { fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10 },
  shortcuts: { gap: 10 },
  shortcut: { minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 3, paddingVertical: 8, borderRadius: 20 },
  shortcutLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.68 },
  modal: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: '#18212B66' },
  plan: { width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: 21, padding: 16, gap: 6 },
  planRow: { flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: StyleSheet.hairlineWidth },
  planLink: { flex: 1, alignItems: 'center', flexDirection: 'row', gap: 8, paddingVertical: 8 },
  planLabel: { flex: 1, fontSize: 14, fontWeight: '600' },
  checkTarget: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  check: { width: 19, height: 19, borderWidth: 1.5, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  close: { minHeight: 44, paddingHorizontal: 8, alignSelf: 'flex-end', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
});
