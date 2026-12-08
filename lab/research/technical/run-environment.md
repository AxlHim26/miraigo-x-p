# Chạy môi trường dev [V — đã chạy thành công 2026-11-11]

## Backend (`../miraigo-be`)
- Cần Docker (JDK máy là 17, backend cần 21 → dùng Docker, không `mvnw`).
- File cục bộ không commit: `.env` (từ `.env.example`; JWT secret tự sinh, `AUTH_COOKIE_SECURE=false`, `SAME_SITE=Lax`, CORS localhost) và `compose.override.yaml` (đã thêm vào `.git/info/exclude`; db map `5433:5432`, volume `miraigo_dev_pg`). Tài khoản admin dev: xem `ADMIN_*` trong `.env`.
- `docker compose up -d --build` → `http://localhost:8080`. Readiness `/actuator/health/readiness`. Health tổng DOWN do SMTP giả (bình thường).
- Redis `nihongo_master_redis` đã chạy sẵn, dùng lại. Dừng: `docker compose down`.
- Bẫy: cổng 5432 bị Postgres máy chiếm; volume `nihongo-master_postgres_data` cũ có mật khẩu khác → không xoá.

## App (`miraigo-x-p`)
- `npm install`; `assets/` đã chép từ template Expo (`create-expo-app --template default`); alias `@/assets` → `./assets`.
- Web: `npx expo start --web --port 8081`.
- Android: emulator **Pixel_4** (Pixel_Stable hỏng: thiếu system image android-33; chỉ có 36.1). Cần `ANDROID_HOME=ANDROID_SDK_ROOT=~/Android/Sdk`.
  `emulator -avd Pixel_4 -no-snapshot-save &` → `adb reverse tcp:8080 tcp:8080; adb reverse tcp:8081 tcp:8081` → `npx expo start --android --port 8081`.
- Lần đầu Expo Go chỉ hiện spinner: mở lại bằng `adb shell am start -a android.intent.action.VIEW -d "exp://<IP-LAN>:8081" host.exp.exponent`.
- Tránh `CI=1` nếu muốn hot reload (CI tắt reload). Tránh `pkill -f "expo start"` (giết luôn shell) → dùng `pgrep -f "[e]xpo start"`.

## Bẫy khi chạy từ Claude Code [V]
- KHÔNG dùng `pgrep -f "[e]xpo start"` / `pkill -f` trong cùng lệnh bash: nó khớp chính dòng lệnh → tự giết shell (exit 144). Lưu pid khi khởi động (`echo $! > metro.pid`) rồi `kill $(cat metro.pid)`.
- Tiến trình nền cần `setsid nohup ... < /dev/null &` để sống sau khi lệnh bash kết thúc; emulator/Metro không tự sống qua phiên mới → khởi động lại.
- Expo Go: mở lần đầu sau `force-stop` hay về màn hình chính; mở lại lần hai là vào app. Nút Tools nổi của Expo Go che góc phải trên (dev-only).
- Test trên emulator bằng adb: `input tap x y`, `input text`, `exec-out screencap -p`; mật khẩu có `#` truyền dạng `input text "'$PW'"`.
- Kiểm logic client không cần UI: Node 26 chạy TS bằng `--experimental-strip-types`; sao chép file vào thư mục tạm, đổi alias `@/` và stub `react-native`/`expo-secure-store`.
- Metro CI=1: không watch file, không sinh lại typed routes (`.expo/types/router.d.ts`), phục vụ code cũ nếu không restart. Sau khi thêm/sửa route phải restart Metro. Lấy pid ĐÚNG bằng cổng: `ss -ltnp | grep 8081` (pid trong `$!` là wrapper npx, kill nó không dừng Metro → Metro cũ giữ cổng, Metro mới chết im lặng, app chạy code cũ). Dấu hiệu: log chỉ có "Bundled … (1 module)".
- Typed route động: dùng `router.push(\`/course/${id}\` as Href)` vì kiểu không cập nhật kịp.
- Test: `npm test`. Mock storage trong test dùng `jest.requireActual('@/test/memory-storage')` bên trong factory `jest.mock` (biến ngoài bị hoist → TDZ/undefined).
- Đổi `slug` trong app.json (T1) làm Expo Go mất SecureStore → phải đăng nhập lại. Deep link tới màn bất kỳ: `adb shell am start -a android.intent.action.VIEW -d "exp://<IP-LAN>:8081/--/vocabulary" host.exp.exponent` (màn mở bằng deep link KHÔNG có back stack: nút back thoát app).
- Chạy tay luồng flashcard bằng adb: nút "Show answer" và hàng 4 nút Again/Hard/Good/Easy cùng y≈1078 (màn 1080×2280): x=175/418/660/900.
