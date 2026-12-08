import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

function PhoneOnly() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/courses" label="Khóa học" />
      <LearnerHeading title="Lộ trình học" description="Màn hình này hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}

export { PhoneOnly as TrackLessonScreen, PhoneOnly as TrackPathScreen, PhoneOnly as TrackPracticeScreen };
