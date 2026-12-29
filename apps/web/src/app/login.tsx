import { Redirect } from 'expo-router';
import { LoginScreen } from '@/features/auth/components/login-screen';
import { autoLoginActive } from '@/integrations/auth/local-session';

export default function LoginRoute() {
  return autoLoginActive() ? <Redirect href="/" /> : <LoginScreen />;
}
