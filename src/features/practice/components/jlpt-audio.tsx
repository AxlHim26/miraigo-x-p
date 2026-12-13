import { StudyAudio } from '@/components/ui/study-audio';

/** Web: the browser-link player. */
export function JlptAudio({ url }: { url: string }) {
  return <StudyAudio url={url} />;
}
