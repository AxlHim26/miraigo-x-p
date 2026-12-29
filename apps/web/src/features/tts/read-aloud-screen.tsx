import { ThemedText } from '@/components/themed-text';
import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

export default function ReadAloudScreen() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/practice" label="Luyện tập" />
      <LearnerHeading title="Đọc văn bản" />
      <ThemedText themeColor="textSecondary">Tính năng này hiện chỉ có trên ứng dụng di động.</ThemedText>
    </LearnerCanvas>
  );
}
