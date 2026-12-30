import { Redirect } from 'expo-router';

/** AI listening lessons live on the web; the app keeps its own listening library. */
export default function AiListeningRoute() {
  return <Redirect href="/practice/listening/library" />;
}
