import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

export function YouTubeHistoryScreen() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/" label="Trang chủ" />
      <LearnerHeading title="Xem gần đây" description="Tính năng này hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}
