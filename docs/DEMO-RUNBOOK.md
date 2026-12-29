# MiraiGo – hướng dẫn chạy demo (bảo vệ đồ án 7:30 18/12)

Cách chắc nhất: **máy tính + điện thoại cắm cáp USB**. Không cần Internet, Cloudflare hay HTTPS.

## 0. Trước giờ thi (tối nay)
- Cắm sạc laptop + điện thoại. Tắt chế độ tự khóa màn hình điện thoại.
- Điện thoại: bật *Gỡ lỗi USB*, cắm cáp, chọn "Luôn cho phép máy này". Mở **Expo Go** một lần.
- Chạy mục 1 và mục 2 đến khi app hiện Home có dữ liệu. Sau đó đừng sửa code nữa.
- Sao chép `.env` của backend ra một nơi an toàn (USB/Drive). Không đưa lên GitHub.

## 1. Bật dịch vụ nền (sau khi khởi động lại máy)
Các container này tự chạy lại khi bật Docker (`restart: unless-stopped`):
`nihongo_master_db`, `nihongo_master_redis`, `nihongo_master_app` (cổng 8080),
`miraigo-ai-server`, `miraigo-accent` (VOICEVOX, cổng 50021), `miraigo-tunnel` (Cloudflare).

```bash
sudo systemctl start docker          # nếu Docker chưa chạy
docker ps --format '{{.Names}}: {{.Status}}'
curl -s localhost:8080/actuator/health    # phải thấy {"status":"UP"...}
```

Nếu backend không lên: `cd ~/projects/miraigo-x-p/apps/api && docker compose up -d` rồi xem `docker logs nihongo_master_app`.

**AI platform** (cổng 8090) chạy bằng tay, không có container:
```bash
HF_HOME=$HOME/.cache/omnivoice-trial/hf PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True \
  $HOME/.local/share/japanese-ai-platform/venv/bin/japanese-ai
curl -s localhost:8090/health/ready       # phải trả về 200
```
(Giữ cửa sổ terminal này mở. Cần cho đọc to văn bản và các tính năng AI.)

**Practice engine (AI chat sửa lỗi, "Tạo bằng AI") – dùng Gemini**, cổng 8100, chạy bằng tay:
```bash
cd ~/projects/miraigo-ai-platform-pe          # nhánh feat/practice-engine-gemini
GEMINI_API_KEY="$(cat ~/gemini-key.txt)" PE_PROVIDER=gemini PE_HOST=172.19.0.1 PE_PORT=8100 \
  PYTHONPATH=src ~/.local/share/practice-engine/venv/bin/python -m practice_engine.main
curl -s http://172.19.0.1:8100/health          # {"status":"ok"}
```
- Backend đã trỏ sẵn `PRACTICE_ENGINE_URL=http://172.19.0.1:8100` (trong `.env`).
- Khóa Gemini lưu ở `~/gemini-key.txt` (gói miễn phí, có giới hạn số lần gọi mỗi phút; nếu bấm nhiều có thể bị chậm hoặc lỗi 429, thử lại sau vài giây).
- Gemini đôi khi trả 503 khi bận; engine đã tự thử lại tối đa 3 lần.
- Nội dung do AI tạo có thể chưa hoàn hảo (ví dụ câu hỏi bài đọc đôi khi hơi lạ). Kiểm tra trước khi đưa lên màn hình.

## 2. Chạy app trên điện thoại
```bash
cd ~/projects/miraigo-x-p-main          # nhánh feat/cozy-mascot (giao diện mới)
CI=1 EXPO_NO_TELEMETRY=1 EXPO_PUBLIC_DEMO_MODE=false \
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080 EXPO_PUBLIC_AI_BASE_URL=http://localhost:8090 \
EXPO_PUBLIC_VOICE_API_URL=http://localhost:8000 \
EXPO_PUBLIC_API_FALLBACK_URL=https://api.tranphanminhtien.id.vn \
EXPO_PUBLIC_AI_FALLBACK_URL=https://ai.tranphanminhtien.id.vn \
npx expo start --port 8081

# terminal khác, sau khi cắm điện thoại:
adb devices                                   # phải thấy 1 thiết bị "device"
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8080 tcp:8080
adb reverse tcp:8090 tcp:8090
adb reverse tcp:8000 tcp:8000                 # mô hình nhận diện ngôn ngữ tự huấn luyện
adb shell am force-stop host.exp.exponent
adb shell "am start -a android.intent.action.VIEW -d 'exp://localhost:8081/--/' host.exp.exponent"
```
Lần đầu tải bundle mất khoảng 1 phút. Phải chạy lại `adb reverse` mỗi khi khởi động lại Metro hoặc rút cáp.
**Chế độ cáp / không cáp.** Còn cáp thì app dùng `localhost` qua USB. Rút cáp thì app tự chuyển sang `https://api…` và `https://ai…` (Cloudflare), giữ ở đó 15 giây rồi thử lại cáp. Điều kiện: máy tính có mạng, container `miraigo-tunnel` đang chạy, điện thoại có Wi-Fi/4G, và đã đăng nhập từ trước (phiên tồn tại 24 giờ). App đang mở thì tiếp tục chạy được; **mở lại app hoặc tải lại bundle thì vẫn cần Metro**, tức là cần cáp (xem mục dưới).
- Đã thêm hostname trong Cloudflare: `voice.…` → `localhost:8000` và `app.…` → `localhost:8082`. **Đã thử đầu–cuối không có cáp** (không `adb reverse` nào): app tải bundle qua `exps://app.tranphanminhtien.id.vn`, đăng nhập còn nguyên, chấm phát âm và nhãn ECAPA-TDNN đều chạy.
- Chạy hai Metro (cần RAM; nếu máy thiếu RAM thì chỉ chạy cái cần dùng):
```bash
cd ~/projects/miraigo-x-p-main
export CI=1 EXPO_NO_TELEMETRY=1 EXPO_PUBLIC_DEMO_MODE=false \
  EXPO_PUBLIC_API_BASE_URL=http://localhost:8080 EXPO_PUBLIC_AI_BASE_URL=http://localhost:8090 \
  EXPO_PUBLIC_VOICE_API_URL=http://localhost:8000 \
  EXPO_PUBLIC_API_FALLBACK_URL=https://api.tranphanminhtien.id.vn \
  EXPO_PUBLIC_AI_FALLBACK_URL=https://ai.tranphanminhtien.id.vn \
  EXPO_PUBLIC_VOICE_FALLBACK_URL=https://voice.tranphanminhtien.id.vn
npx expo start --port 8081                                   # có cáp: exp://localhost:8081
EXPO_PACKAGER_PROXY_URL=https://app.tranphanminhtien.id.vn npx expo start --port 8082   # không cáp
```
  Mở không cáp: `adb shell "am start -a android.intent.action.VIEW -d 'exps://app.tranphanminhtien.id.vn' host.exp.exponent"` hoặc dán `exps://app.tranphanminhtien.id.vn` vào Expo Go (ô "Enter URL manually").
- Không cáp thì **AI platform (8090), practice engine (8100), VOICEVOX và container `miraigo-ai-server` vẫn phải chạy trên máy tính**; tunnel chỉ chuyển tiếp. Triệu chứng khi 8090 chết: app báo "Chưa nhận được kết quả từ dịch vụ phiên âm"; `docker logs miraigo-tunnel` ghi `connection refused ... :8090`.
- Máy này gần hết RAM: một lần khởi động Metro thứ hai đã làm hệ thống giết AI platform và practice engine (mã thoát 137). Sau khi bật Metro, luôn chạy `curl -s localhost:8090/health/ready` và `curl -s http://172.19.0.1:8100/health`.

Muốn app chạy sau khi sửa code: tắt Metro (`fuser -k 8081/tcp`) rồi chạy lại lệnh trên.

## 2b. Bản APK (chạy độc lập, không cần Metro, không cần cáp)
- File: `~/Downloads/MiraiGo.apk` (42 MB, ký bằng khóa debug, cài trực tiếp). Cài: `adb install -r ~/Downloads/MiraiGo.apk`, hoặc chép sang điện thoại và mở file.
- Bản này gọi thẳng `https://api.…`, `https://ai.…`, `https://voice.…` (Cloudflare), nên **điện thoại cần Wi-Fi/4G và máy tính cần mạng + container `miraigo-tunnel`**. Không dùng `localhost`/cáp.
- Điện thoại đang cài sẵn và đã đăng nhập `giangvien`; token sống 24 giờ, sáng mai nên đăng nhập lại. Lần đầu mở màn Luyện phát âm app xin quyền micro, chọn "Trong khi dùng ứng dụng".
- Build lại (khi sửa code, mất ~1–8 phút, tắt bớt AI platform nếu thiếu RAM):
```bash
cd ~/projects/miraigo-x-p-main/android
export ANDROID_HOME=$HOME/Android/Sdk CI=1 NODE_ENV=production EXPO_PUBLIC_DEMO_MODE=false \
  EXPO_PUBLIC_API_BASE_URL=https://api.tranphanminhtien.id.vn EXPO_PUBLIC_AI_BASE_URL=https://ai.tranphanminhtien.id.vn \
  EXPO_PUBLIC_VOICE_API_URL=https://voice.tranphanminhtien.id.vn
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon --max-workers=3 \
  -Dorg.gradle.jvmargs="-Xmx2g -XX:MaxMetaspaceSize=512m" -Pkotlin.compiler.execution.strategy=in-process
# kết quả: android/app/build/outputs/apk/release/app-release.apk
```
- Lần build đầu đã làm hệ thống giết AI platform và practice engine vì thiếu RAM; sau khi build xong phải bật lại (mục 1).

## 2c. Dữ liệu thêm tối 17/12 (video bài học, từ vựng, khóa học)

- **Video bài học** (12 video, tab Khóa học → Video) nằm ở thư mục `~/miraigo-media/audio/lessons/` trên laptop, không nằm trong jar.
  Backend đọc thư mục này qua `compose.override.yaml` (mount `/media`, biến `SPRING_WEB_RESOURCES_STATIC_LOCATIONS`).
  Sau khi bật lại máy, chỉ cần `docker compose up -d` trong `miraigo-x-p/apps/api` là có lại. Nếu xóa thư mục `~/miraigo-media`, video sẽ không phát.
  Dựng lại video: `python3 scripts/demo-data/make-lesson-videos.py ~/miraigo-media/audio/lessons` (cần VOICEVOX ở cổng 50021, ffmpeg).
  Kiểm tra: `curl -sI https://api.tranphanminhtien.id.vn/audio/lessons/n5-so-dem.mp4` phải ra `200` và `video/mp4`.
- Dữ liệu seed của backend (chạy theo thứ tự, đều chạy lại được): `seed.sql` → `seed-courses.sql` → `seed-community.sql` → `seed-videos.sql`.
  Gỡ ra: `unseed-videos.sql`, rồi `unseed.sql`.
- **Phụ đề shadowing được lưu ra đĩa**: `~/.local/share/japanese-ai-platform/captions/<videoId>.json` (giữ 30 ngày, tối đa 500 file).
  Video đã có file ở đây vẫn mở được dù YouTube đang chặn máy này (`AI_CAPTIONS_BLOCKED`); video chưa có file thì không.
  Tắt/bật lại máy phải tự khởi động lại AI platform (cổng 8090) như mục trên; thư mục này vẫn còn.
  Sáng mai: mở đúng các video sẽ demo một lần để chúng được lưu, đừng mở hàng loạt video mới và đừng chạy lại `detect-caption-offsets.py`.
- Khóa N4 và N3 trong tab Khóa học → Chủ đề nằm trong code app (cần build lại APK mới đổi được), không nằm trong database.

## 3. Tài khoản demo
- Học viên đang dùng trên máy: tài khoản `giangvien` (mật khẩu trong `~/projects/miraigo-x-p/apps/api/.env`, mục `LECTURER_*`).
- Admin: mục `ADMIN_*` trong cùng file.
- Dữ liệu demo của `giangvien`: 9 từ đến hạn ôn, cấp 3, bảng xếp hạng tuần hạng 4.
- Muốn xóa dữ liệu demo: `scripts/demo-data/unseed.sql`. Tạo lại: `seed.sql`.
  ```bash
  docker exec -i nihongo_master_db psql -U <POSTGRES_USER> -d <POSTGRES_DB> < ~/projects/miraigo-x-p/apps/api/scripts/demo-data/seed.sql
  ```
- Đề thi N1–N4 vẫn "chờ duyệt"; chỉ có đề N5 đã duyệt.

## 4. Luồng demo gợi ý (khoảng 8–10 phút)
1. **Home:** cấp 3, "Từ vựng cần ôn", nhiệm vụ hôm nay, bảng xếp hạng tuần.
2. **Từ vựng → Ôn tập:** thẻ "9 từ đang chờ" → flashcard (Chưa nhớ / Ôn lại sớm / Đã nhớ), nghe phát âm.
3. **Ngữ pháp:** mẫu ~は~です (công thức chia chip màu, ví dụ tô từ cố định).
4. **Luyện đọc / Luyện nghe:** N4 có nhiều bài mới; làm một bài, nghe giọng đọc.
5. **Đọc to (TTS):** dán một đoạn văn → nghe.
6. **Thi thử JLPT N5** (có furigana, bấm giờ).
7. **AI chat sửa lỗi** (gõ một câu tiếng Nhật sai ngữ pháp → app sửa và giải thích) và **"Tạo bằng AI"** ở Luyện đọc (cần practice engine chạy).

## 5. Nếu có sự cố
| Triệu chứng | Cách xử lý |
|---|---|
| App trắng / "Unable to load" | Metro đã tắt hoặc chưa `adb reverse`. Chạy lại mục 2. |
| Đăng nhập báo lỗi mạng | `curl localhost:8080/actuator/health`; nếu không UP: `docker compose up -d` trong `miraigo-x-p/apps/api`. |
| AI chat báo lỗi / "Tạo bằng AI" lỗi | Practice engine (8100) chưa chạy hoặc hết lượt Gemini; xem mục 1. Nếu vẫn lỗi thì bỏ qua phần này. |
| Màn Luyện phát âm không có dòng "Do mô hình ECAPA-TDNN…" | Container `miraigo-ai-server` (8000) chưa chạy, hoặc thiếu `EXPO_PUBLIC_VOICE_API_URL` / `adb reverse 8000`. Điểm phát âm vẫn hiện bình thường; chỉ mất nhãn ngôn ngữ. Kiểm tra: `curl -s localhost:8000/ -o /dev/null -w '%{http_code}'`. |
| Không có giọng đọc | AI platform (8090) hoặc VOICEVOX (50021) chưa chạy; xem mục 1. |
| Điện thoại không thấy trong `adb devices` | Rút cắm lại cáp, bật Gỡ lỗi USB, chọn "Luôn cho phép". |
| Email xác nhận không đến | Xem hộp Spam. Link mở bằng `https://api.tranphanminhtien.id.vn`. Hoặc dùng tài khoản có sẵn. |
| Mất hết cách | Bật video dự phòng đã quay. |

## 6. Địa chỉ công khai (Cloudflare Tunnel, tùy chọn)
- API: https://api.tranphanminhtien.id.vn  (→ localhost:8080)
- AI: https://ai.tranphanminhtien.id.vn  (→ localhost:8090)
- Container `miraigo-tunnel` dùng token trong `~/cloudflared-token.txt`. Tắt: `docker stop miraigo-tunnel`.
- Sau buổi thi: nên Refresh token ở Cloudflare và đổi mật khẩu admin/giảng viên.

## 7. Nhánh code (đã backup lên fork JunCodera1)
- App: `feat/cozy-mascot` (giao diện mới), `feat/lesson-content` (bài đọc/nghe mới)
- Backend: `fix/email-verification-page`
- AI platform: `feat/practice-engine-gemini` (practice engine dùng Gemini; chưa push)
- Các nhánh này chưa merge vào `main`.
