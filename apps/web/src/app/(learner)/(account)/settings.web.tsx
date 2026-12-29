import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import WebLink from '@/features/web/components/web-link';
import ThemeToggle from '@/features/web/theme/theme-toggle';

export default function WebSettingsRoute() {
  return (
    <Stack spacing={3} className="mx-auto w-full max-w-2xl">
      <Typography variant="h4" fontWeight={700}>Tài khoản & Cài đặt</Typography>
      <Stack direction="row" justifyContent="space-between" alignItems="center" className="app-card rounded-2xl p-4">
        <Typography fontWeight={600}>Giao diện</Typography>
        <ThemeToggle />
      </Stack>
      <Stack direction="row" flexWrap="wrap" gap={1.5}>
        <Button variant="outlined" component={WebLink} href="/account/profile">Thông tin cá nhân</Button>
        <Button variant="outlined" component={WebLink} href="/account/security">Bảo mật tài khoản</Button>
        <Button variant="outlined" component={WebLink} href="/account/learning">Cài đặt học tập</Button>
      </Stack>
    </Stack>
  );
}
