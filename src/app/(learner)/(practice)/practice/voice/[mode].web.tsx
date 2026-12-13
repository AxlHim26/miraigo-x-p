import { useLocalSearchParams } from 'expo-router';

import NotFound from '@/features/web/components/empty-state';
import WebLink from '@/features/web/components/web-link';
import Pronunciation from '@/features/web/practice/voice/practice-pronunciation-view';
import Shadowing from '@/features/web/practice/voice/practice-shadowing-view';
import Transcribe from '@/features/web/practice/voice/practice-transcribe-view';

export default function VoicePracticeRoute() {
  const { mode } = useLocalSearchParams<{ mode: string }>();
  if (mode === 'pronunciation') return <Pronunciation />;
  if (mode === 'shadowing') return <Shadowing />;
  if (mode === 'transcribe') return <Transcribe />;
  return <NotFound icon={null} title="Không tìm thấy bài luyện" action={<WebLink href="/practice">Luyện tập</WebLink>} />;
}
