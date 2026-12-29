import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

export function DeckScreen() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/vocabulary" label="Từ vựng" />
      <LearnerHeading title="Bộ từ" description="Màn hình này hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}
