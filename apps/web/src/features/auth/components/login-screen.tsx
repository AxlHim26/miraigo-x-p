import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import {
  AuthBrand,
  AuthButton,
  AuthField,
  AuthLink,
  AuthMessage,
  AuthScreen,
} from '@/features/auth/components/auth-screen';
import { env } from '@/core/config/env';
import { useRestoreSession } from '@/features/auth/hooks/use-restore-session';
import { authenticate } from '@/features/auth/services/auth-service';
import {
  clearPendingVerification,
  readPendingVerification,
} from '@/features/auth/services/pending-verification';
import { authStorage } from '@/integrations/auth/auth-storage';
import { ApiError } from '@/shared/utils/api-error';

export function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  useEffect(() => {
    readPendingVerification().then((pending) => setAwaitingVerification(Boolean(pending)));
  }, []);
  const mutation = useMutation({
    mutationFn: () => authenticate(username.trim(), password),
    onSuccess: async ({ token }) => {
      if (!env.demoMode) await authStorage.setAccessToken(token);
      await clearPendingVerification();
      router.replace('/');
    },
  });
  const restoring = useRestoreSession();
  const { expired } = useLocalSearchParams<{ expired?: string }>();

  if (restoring) {
    return (
      <AuthScreen>
        <AuthBrand />
        <ActivityIndicator accessibilityLabel="Đang kiểm tra phiên đăng nhập" />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <AuthBrand />
      {env.demoMode && <AuthButton title="Mở bản demo" onPress={() => router.replace('/')} />}
      {expired && !mutation.isError ? <AuthMessage message="Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." /> : null}
      {mutation.isError ? (
        <AuthMessage
          message={
            mutation.error instanceof ApiError
              ? mutation.error.message
              : 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'
          }
        />
      ) : null}
      <AuthField
        label="Tên đăng nhập"
        placeholder="Nhập tên đăng nhập"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
      />
      <AuthField
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={() => mutation.mutate()}
      />
      <AuthButton
        title="Đăng nhập"
        pending={mutation.isPending}
        disabled={!username.trim() || !password}
        onPress={() => mutation.mutate()}
      />
      {awaitingVerification || (mutation.error instanceof ApiError && mutation.error.status === 403) ? (
        <AuthLink prompt="Chưa xác minh email?" label="Nhập mã hoặc gửi lại email" href="/verify-email" />
      ) : null}
      <AuthLink prompt="Chưa có tài khoản?" label="Đăng ký ngay" href="/register" />
    </AuthScreen>
  );
}
