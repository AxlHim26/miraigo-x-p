import { Redirect } from 'expo-router';

export { VideoLibraryScreen } from './video-library-screen.native';
export { VideoChannelScreen, VideoSectionScreen } from './video-list-screen.native';

/** Vertical Shorts need a phone; the browser sends the old link back to the library. */
export function ShortsScreen() {
  return <Redirect href="/videos" />;
}
