import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

function PhoneOnly() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/practice" label="Luyện tập" />
      <LearnerHeading title="Kho video" description="Tính năng này hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}

export { PhoneOnly as VideoLibraryScreen, PhoneOnly as ShortsScreen, PhoneOnly as VideoChannelScreen, PhoneOnly as VideoSectionScreen };
