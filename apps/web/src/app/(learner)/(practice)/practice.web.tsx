import { Redirect } from 'expo-router';

// /practice is the JLPT Dojo on mobile. Screens shared with mobile go "back" here,
// so on web it opens the JLPT page (the sidebar's "Luyện tập" tab links to the chat itself).
export default function PracticeRoute() {
  return <Redirect href="/practice/jlpt" />;
}
