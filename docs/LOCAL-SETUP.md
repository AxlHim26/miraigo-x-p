# Chạy toàn bộ MiraiGo trên máy

Hướng dẫn này chạy mọi thứ trên một máy bằng Docker: API, PostgreSQL, Redis,
trang admin, app học viên (web, iOS, Android) và dịch vụ AI.

## 1. Cần cài trước

| Công cụ | Ghi chú |
|---|---|
| Git | để kéo repo |
| Docker | Docker Desktop, hoặc Colima trên macOS (`brew install colima docker docker-compose`) |
| Docker Compose 2.20 trở lên | lệnh `docker compose` hoặc `docker-compose` đều được |
| Expo Go | cài trên điện thoại nếu muốn chạy app iOS/Android |

Docker cần ít nhất **4 CPU và 5 GB RAM**. Với Colima:

```bash
colima start --cpu 4 --memory 5
```

Colima chỉ chia sẻ thư mục home (`~`) cho Docker. Hãy clone repo vào trong home
(ví dụ `~/projects/miraigo-x-p`), không clone vào `/tmp` hay ổ khác.

Node.js, Java và Python không bắt buộc: mọi thứ build trong container.

## 2. Kéo repo và tạo file môi trường

```bash
git clone https://github.com/AxlHim26/miraigo-x-p.git
cd miraigo-x-p
cp .env.example .env
```

`.env` ở thư mục gốc chứa **mọi** cấu hình của cả stack. Giá trị mẫu chạy
được ngay trên máy:

| Biến | Giá trị mẫu | Dùng để |
|---|---|---|
| `POSTGRES_PASSWORD` | `miraigo_local_password` | mật khẩu database |
| `JWT_SECRET_KEY` | chuỗi base64 có sẵn | ký token đăng nhập |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `admin` / `Admin@123456` | tài khoản admin tạo ở lần chạy đầu |
| `GROQ_API_KEY` | trống | AI chat, đọc hiểu, luyện ngữ pháp, đề JLPT |
| `LAN_IP` | trống | IP LAN của máy, để điện thoại kết nối |
| `MOBILE_API_BASE_URL` | `http://localhost:8080` | API cho app trên điện thoại |

Nên điền thêm:

- `GROQ_API_KEY`: lấy tại https://console.groq.com/keys. Nếu bỏ trống, các tính
  năng AI chat và luyện tập bằng AI báo lỗi, phần còn lại vẫn chạy.
- Đổi `POSTGRES_PASSWORD`, `JWT_SECRET_KEY`, `ADMIN_PASSWORD` nếu máy mở ra ngoài
  localhost.

> Mật khẩu PostgreSQL được ghi vào volume ở lần chạy đầu. Đổi
> `POSTGRES_PASSWORD` sau đó thì API sẽ không đăng nhập được database. Muốn làm
> lại từ đầu: `docker-compose down -v` (xóa luôn dữ liệu).

## 3. Chạy

```bash
docker-compose up -d --build
```

Lần đầu mất khoảng 5–15 phút để tải thư viện Maven, npm, pip và build. Các lần
sau chỉ vài giây. Xem tiến độ:

```bash
docker-compose ps
docker-compose logs -f app      # API
```

API sẵn sàng khi log có dòng `Started JapanWebApplication` (khoảng 30 giây).
Lần đầu mở http://localhost:8081, Expo cần 1–2 phút để build bundle web; màn
hình đen trong lúc đó là bình thường (`docker-compose logs -f web` hiện phần trăm).

| Dịch vụ | Container | Địa chỉ |
|---|---|---|
| API | `nihongo_master_app` | http://localhost:8080 (kiểm tra: http://localhost:8080/actuator/health) |
| PostgreSQL | `nihongo_master_db` | `localhost:5432` |
| Redis | `nihongo_master_redis` | `localhost:6379` |
| Admin | `miraigo_admin` | http://localhost:3002 |
| App học viên trên web | `miraigo_web` | http://localhost:8081 |
| App học viên trên iOS/Android | `miraigo_web` | mã QR trong `docker-compose logs -f web` |
| AI | `miraigo_ai_platform` | http://localhost:8090 (tài liệu API: http://localhost:8090/docs) |

## 4. Các app nói chuyện với nhau thế nào

```
Trình duyệt ──► Admin :3002 ──(mạng Docker)──► API :8080 ──► PostgreSQL, Redis
Trình duyệt ──► Web :8081 ─────────────────────► API :8080 ──► Groq (AI chat)
                       └──────────────────────► AI  :8090 ──(mạng Docker)──► API (kiểm tra token)
Điện thoại ──► Expo :8081 (LAN) ──────────────► API http://<LAN_IP>:8080
```

- Admin gọi API qua mạng nội bộ của Docker (`http://app:8080`). `.env.local` của
  admin không ảnh hưởng khi chạy bằng Docker.
- App web gọi API và AI từ trình duyệt, qua `WEB_API_BASE_URL` và `AI_BASE_URL`.
- AI kiểm tra token của học viên bằng cách hỏi API (`JAI_AUTH_MODE=backend`).
- CORS của API luôn mở cho `localhost:3000`, `3001`, `3002`, `8081`
  (`compose.api.override.yaml`).
- Đăng ký xong là đăng nhập luôn: không có bước xác thực email, không cần cấu hình mail.

## 5. Đăng nhập

- **Admin:** mở http://localhost:3002, đăng nhập bằng `ADMIN_USERNAME` /
  `ADMIN_PASSWORD` trong `.env`. Tài khoản này chỉ được tạo khi database chưa có
  admin nào.
- **Học viên:** mở http://localhost:8081, bấm đăng ký để tạo tài khoản mới.

## 6. Chạy trên điện thoại (Expo Go)

1. Điện thoại và máy tính dùng chung một mạng Wi-Fi.
2. Lấy IP LAN của máy: `ipconfig getifaddr en0` (macOS), `ipconfig` (Windows),
   `hostname -I` (Linux).
3. Sửa `.env`, ví dụ IP là `192.168.1.20`:

   ```bash
   LAN_IP=192.168.1.20
   MOBILE_API_BASE_URL=http://192.168.1.20:8080
   AI_BASE_URL=http://192.168.1.20:8090
   ```

4. Tạo lại container web: `docker-compose up -d web`
5. Mở `docker-compose logs -f web`, quét mã QR bằng Expo Go (Android) hoặc ứng
   dụng Camera (iOS).

Muốn xem app trên điện thoại với dữ liệu mẫu mà không cần API: đặt
`DEMO_MODE=true` rồi chạy lại `docker-compose up -d web`. Chế độ này không áp
dụng cho bản web.

## 7. Nhận dạng giọng nói (tùy chọn)

Dịch vụ AI chạy được ngay cho phân tích tiếng Nhật (furigana, romaji, chia
động từ). Nhận dạng giọng nói và chấm phát âm cần tải model (vài trăm MB, từ GitHub của sherpa-onnx)
vào `apps/ai/models`:

```bash
apps/ai/scripts/download_models.sh apps/ai/models
docker-compose restart ai
```

## 8. Lệnh hay dùng

```bash
docker-compose ps                     # trạng thái
docker-compose logs -f admin web      # xem log
docker-compose up -d --build app      # build lại API sau khi sửa code Java
docker-compose restart admin          # khởi động lại admin
docker-compose down                   # tắt, giữ dữ liệu
docker-compose down -v                # tắt và xóa database, Redis, node_modules
```

Admin và web tự tải lại khi sửa code (thư mục `apps/admin` và `apps/web` được
gắn thẳng vào container). API cần build lại.

## 9. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `container name "/nihongo_master_db" is already in use` | Container cũ từ repo miraigo-be còn đó. Chạy `docker-compose down` trong thư mục miraigo-be (không mất dữ liệu). |
| `port is already allocated` | Một chương trình khác đang dùng 8080, 3002, 8081, 8090 hoặc 5432. Tắt nó, hoặc đổi `APP_PORT` trong `.env`. |
| Admin hoặc web khởi động lại liên tục, log báo `Couldn't find any pages or app directory` hoặc `package.json does not exist` | Docker không thấy thư mục code. Với Colima, chuyển repo vào trong thư mục home. Với Docker Desktop, thêm thư mục repo vào Settings → Resources → File sharing. |
| API dừng ngay, log báo `password authentication failed` | `POSTGRES_PASSWORD` khác với lần tạo volume đầu. Đặt lại mật khẩu cũ, hoặc `docker-compose down -v`. |
| API bị tắt giữa chừng, `docker-compose ps` báo `exited (137)` | Docker thiếu RAM. Tăng lên 5 GB trở lên. |
| Admin báo "Yêu cầu không hợp lệ" | Mở admin bằng đúng http://localhost:3002, không dùng 127.0.0.1 hay IP khác. |
| Web báo lỗi mạng khi đăng nhập | Chờ API chạy xong (`curl localhost:8080/actuator/health`). |
| Điện thoại không tải được app | Kiểm tra `LAN_IP`, cùng Wi-Fi, tường lửa mở cổng 8081 và 8080. |
| AI chat báo lỗi | Điền `GROQ_API_KEY` rồi `docker-compose up -d app`. |

## 10. Chạy từng app không dùng Docker

Mỗi app có `.env.example` riêng với địa chỉ localhost:

| App | Lệnh | Cần |
|---|---|---|
| API | `cd apps/api && cp .env.example .env && docker-compose up -d` | Docker |
| Admin | `cd apps/admin && cp .env.example .env.local && npm install && npm run dev` | Node 24 |
| Web | `cd apps/web && cp .env.example .env && npm install && npm run web` | Node 24 |
| AI | xem [apps/ai/README.md](../apps/ai/README.md) | Python 3.12 |
