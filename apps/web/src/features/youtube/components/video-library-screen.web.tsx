import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerHeading } from '@/components/ui/learner-glass';

export { VideoLibraryScreen } from './video-library-screen.native';
export { VideoChannelScreen, VideoSectionScreen } from './video-list-screen.native';

/** Vertical Shorts need a phone; the browser has the library, channels and shadowing. */
export function ShortsScreen() {
  return (
    <LearnerCanvas>
      <LearnerBack href="/videos" label="Kho video" />
      <LearnerHeading title="Shorts" description="Video ngắn dạng dọc hiện chỉ có trên ứng dụng điện thoại." />
    </LearnerCanvas>
  );
}
