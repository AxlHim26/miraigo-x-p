import { Redirect } from 'expo-router';

/** On web the scenario list lives inside AI chat. */
export default function AiDialogueRedirect() {
  return <Redirect href="/practice/chat" />;
}
