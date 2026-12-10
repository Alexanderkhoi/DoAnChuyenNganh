# CARRENT AI — Nền tảng thuê xe tự lái tại Đà Nẵng & Quảng Nam

CARRENT AI là hệ thống đặt thuê xe tự lái trực tuyến phục vụ chuyên biệt khu vực **Đà Nẵng & Quảng Nam** (Hải Châu, Sơn Trà, Ngũ Hành Sơn, Cẩm Lệ, Sân bay Quốc tế Đà Nẵng, TP. Hội An, TP. Tam Kỳ), tích hợp xác thực eKYC bằng AI/OCR, thanh toán trực tuyến (VNPay, MoMo, ZaloPay, VietQR), quản lý bàn giao – nghiệm thu trả xe và trợ lý ảo AI tư vấn xe theo dữ liệu thực tế.

---

## Công nghệ sử dụng

- **Frontend**: React 18, React Router DOM 7, Vite 6, Tailwind CSS 4, Google OAuth (`@react-oauth/google`), font Roboto.
- **Backend**: Node.js (ESM), Express 4, PostgreSQL (`pg`), JWT + HTTP-only Cookie, Multer, Nodemailer.
- **Dịch vụ tích hợp**: Cloudinary (lưu trữ ảnh), Gemini AI (`gemini-2.5-flash-lite` cho Chatbot & OCR eKYC), VNPay / MoMo / ZaloPay / VietQR (hỗ trợ Sandbox cục bộ).
- **Triển khai**: Docker, Docker Compose, Nginx reverse proxy.

---

## Chức năng theo 4 vai trò

1. **Khách vãng lai (Guest)**:
   - Xem trang chủ, tìm kiếm và lọc xe theo khu vực Đà Nẵng & Quảng Nam, số chỗ, truyền động, nhiên liệu, khoảng giá.
   - Xem chi tiết xe, thông số kỹ thuật, đánh giá, kiểm tra lịch trống theo ngày/giờ.
   - Tra cứu hướng dẫn thuê xe, chính sách thuê xe, gửi yêu cầu liên hệ và trò chuyện với Chatbot AI.
2. **Khách hàng (Customer)**:
   - Đăng ký (OTP Email) / Đăng nhập / Đăng nhập Google, quản lý hồ sơ cá nhân & đổi mật khẩu.
   - Tải lên & xác nhận hồ sơ eKYC (CCCD 2 mặt + GPLX).
   - Đặt xe, áp dụng mã khuyến mãi, chọn hình thức đặt cọc & thông tin người nhận xe.
   - Thanh toán qua VNPay, MoMo, ZaloPay hoặc VietQR (kèm đếm ngược 2 phút).
   - Theo dõi tiến trình đơn thuê 5 bước, tải biên nhận, gửi yêu cầu hủy / gia hạn / trả xe, liên kết ví điện tử, nhận thông báo và đánh giá chuyến đi.
3. **Nhân viên (Staff)**:
   - Dashboard tổng quan vận hành, tiếp nhận & phản hồi phiếu hỗ trợ, trò chuyện trực tiếp với khách hàng.
   - Kiểm duyệt hồ sơ eKYC (duyệt / từ chối kèm lý do).
   - Quản lý đơn thuê: duyệt yêu cầu hủy/gia hạn, xác nhận bàn giao xe (`PAID` → `RENTING`) và nghiệm thu trả xe (`RENTING` / `RETURN_REQUESTED` → `COMPLETED` + chọn trạng thái xe sau nghiệm thu `AVAILABLE` hoặc `MAINTENANCE` + tính hoàn cọc).
4. **Quản trị viên (Admin)**:
   - Toàn quyền nhân viên + Dashboard doanh thu & thống kê theo tháng / trạng thái đơn.
   - Quản lý xe & loại xe, quản lý giao dịch & hoàn tiền, quản lý mã khuyến mãi, quản lý người dùng & phân quyền, cấu hình nội dung (chính sách, FAQ, liên hệ) và cấu hình Chatbot AI.

---

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị viên (Admin) | `admin@carrentai.vn` | `Admin@123` |
| Nhân viên (Staff) | `staff@carrentai.vn` | `Staff@123` |

*(Khách hàng có thể đăng ký tài khoản mới trực tiếp trên `/register`.)*

---

## Hướng dẫn chạy Local

### 1. Yêu cầu hệ thống
- Node.js `>= 20`
- PostgreSQL `>= 15`

### 2. Cài đặt & Cấu hình
1. Cài dependencies cho cả root, `client` và `server`:
   ```bash
   npm run install:all
   ```
2. Sao chép file cấu hình mẫu:
   - `server/.env.example` → `server/.env` (điền `DATABASE_URL`, `JWT_SECRET`, `OTP_SECRET` và các khóa dịch vụ nếu cần).
   - `client/.env.example` → `client/.env` (đặt `VITE_API_URL=http://localhost:4000`).
3. Khởi tạo database và dữ liệu mẫu:
   ```bash
   cd server
   node scripts/migrate.js
   node scripts/seed-cars.js
   ```
4. Chạy đồng thời Client (`http://localhost:1234`) và Server (`http://localhost:4000`) từ thư mục gốc:
   ```bash
   npm run dev
   ```

---

## Hướng dẫn chạy bằng Docker Compose

1. Đảm bảo đã tạo `server/.env` từ `server/.env.example`.
2. Khởi chạy toàn bộ 3 container (`postgres`, `server`, `client`):
   ```bash
   docker compose up -d --build
   ```
3. Truy cập ứng dụng:
   - Giao diện web (Nginx): `http://localhost:8080`
   - API Backend: `http://localhost:4000/api/health`
4. Nếu cần chạy migration / seed bổ sung trong container `server`:
   ```bash
   docker compose exec server node scripts/migrate.js
   docker compose exec server node scripts/seed-cars.js
   ```

---

## Hướng dẫn Deploy

### Phương án 1: Docker trên VPS (Ubuntu + Nginx/SSL)
1. Clone repo lên VPS, tạo `server/.env` với `NODE_ENV=production`, `JWT_SECRET`/`OTP_SECRET` mạnh, và `CLIENT_URL=https://your-domain.com`.
2. Chạy `docker compose up -d --build`.
3. Cấu hình Nginx host hoặc Cloudflare Tunnel trỏ HTTPS về port `8080` (container `client` đã proxy `/api/` và `/uploads/` sang `server:4000`).

### Phương án 2: Render (Backend + PostgreSQL) & Vercel (Frontend)
1. **Backend (Render)**:
   - Tạo PostgreSQL trên Render và Web Service trỏ tới thư mục `server/` (Build: `npm ci --omit=dev`, Start: `node src/index.js`).
   - Thiết lập `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `OTP_SECRET`, `CLIENT_URL=https://your-app.vercel.app`.
2. **Frontend (Vercel)**:
   - Import repo, đặt Root Directory là `client`, Build Command `npm run build`, Output Directory `dist`.
   - Thêm biến môi trường `VITE_API_URL=https://your-api.onrender.com` và `VITE_GOOGLE_CLIENT_ID`.
