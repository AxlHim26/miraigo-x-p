import { authenticate as signIn } from '@/features/auth/services/auth-service';

export { registerAccount } from '@/features/auth/services/auth-service';

export function authenticate({ username, password }: { username: string; password: string }) {
  return signIn(username, password);
}
