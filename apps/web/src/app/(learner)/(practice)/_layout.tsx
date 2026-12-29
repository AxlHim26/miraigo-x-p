import { Platform } from 'react-native';

export { default } from '@/components/learner-stack';

// On web /practice redirects to the chat, so keeping it under every practice page sent "back" to the chat.
export const unstable_settings = Platform.OS === 'web' ? {} : { anchor: 'practice' };
