import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

export function VocabularyTools() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/vocabulary" label="Từ vựng" />
      <LearnerHeading title="Công cụ từ vựng" description="Màn hình này hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}
