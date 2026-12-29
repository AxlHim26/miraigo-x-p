# Deploy MiraiGo Expo Web lên Vercel

Dự án dùng Expo Router server output và API tra từ điển. api/index.ts dùng adapter expo-server cho Vercel. vercel.json xuất static assets từ dist/client và đưa các request còn lại vào server handler. Cấu hình theo https://docs.expo.dev/router/web/server-runtime/#vercel.

1. Đưa các thay đổi lên repository GitHub của miraigo-x-p.
2. Trên Vercel chọn Add New → Project → Import repository.
3. Nếu repository chính là miraigo-x-p, dùng Root Directory mặc định. Nếu repository chứa cả bộ dự án, chọn thư mục miraigo-x-p.
4. Framework Preset chọn Other. Cấu hình đã nằm trong vercel.json. Build Command là npm run web:build và Output Directory là dist/client.
5. Thêm biến môi trường dưới đây trước khi build, thay URL minh họa bằng địa chỉ backend công khai thực tế.

```dotenv
EXPO_PUBLIC_APP_ENV=production
EXPO_PUBLIC_DEMO_MODE=false
EXPO_PUBLIC_DEV_AUTO_LOGIN=false
EXPO_PUBLIC_API_BASE_URL=https://api.example.com
EXPO_PUBLIC_WEB_API_BASE_URL=https://api.example.com
MIRAIGO_WEB_DEV=0
```

Chỉ thêm EXPO_PUBLIC_AI_BASE_URL và EXPO_PUBLIC_VOICE_API_URL khi các dịch vụ tương ứng đã có URL HTTPS công khai. Mọi biến EXPO_PUBLIC_ đều có thể xuất hiện trong JavaScript tải xuống trình duyệt. Không đặt mật khẩu database, JWT secret hay khóa nhà cung cấp AI vào các biến này.

6. Deploy project. Khi có tên miền Vercel, thêm chính xác origin đó vào CORS_ALLOWED_ORIGINS của backend, cùng các origin đang dùng. Cập nhật EMAIL_VERIFICATION_WEB_BASE_URL hoặc NEXT_PUBLIC_APP_URL ở backend để email xác minh trỏ về tên miền web mới. Nếu dùng cookie refresh qua hai origin, cấu hình cookie của backend phải phù hợp với HTTPS và cách đặt tên miền.
7. Sau khi đổi EXPO_PUBLIC_ trên Vercel, Redeploy để các giá trị mới được đưa vào bundle.

Backend Spring Boot, PostgreSQL, Redis và dịch vụ AI/voice cần được triển khai riêng. URL localhost và địa chỉ IP Wi-Fi của máy phát triển không dùng được cho người truy cập website công khai.

Sau deploy, kiểm tra landing, đăng nhập, refresh trực tiếp một URL bài học, từ điển /api/dictionary?word=日本, dữ liệu từ vựng/JLPT và thao tác đăng xuất. Backend không có học liệu thì danh sách thực tế sẽ rỗng.

Cấu hình mới chỉ chuẩn bị repo cho Vercel, chưa tạo project hay xuất bản từ máy này. Adapter bên thứ ba cần được xác minh trên bản Vercel deployment thực tế.
