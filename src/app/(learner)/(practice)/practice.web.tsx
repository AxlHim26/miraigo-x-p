import { Redirect } from 'expo-router';

// The sidebar already lists every practice tool; like miraigo-fe, open the chat.
export default function PracticeRoute() {
  return <Redirect href="/practice/chat" />;
}
