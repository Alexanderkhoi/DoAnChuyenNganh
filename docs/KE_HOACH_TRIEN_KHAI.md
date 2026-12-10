# CARRENT AI – Kế hoạch triển khai chức năng

> Tài liệu này mô tả phần chức năng, cơ sở dữ liệu và REST API để nối vào bộ giao diện hiện có trong `client/`.
> Ngăn xếp: React (JSX) + Tailwind · Express + PostgreSQL · JWT (cookie HTTP-only) + bcrypt · VNPay/MoMo/ZaloPay Sandbox · Cloudinary.

---

## 1. Hiện trạng

| Hạng mục | Trạng thái |
|---|---|
| Giao diện Khách hàng (trang chủ, tìm xe, chi tiết xe, hướng dẫn, hồ sơ, eKYC, đặt xe, thanh toán, đơn thuê) | Có giao diện, chưa có chức năng thật |
| Giao diện Quản trị (dashboard, xe, eKYC, đơn thuê, giao dịch, người dùng, báo cáo) | Có giao diện, chưa có chức năng thật |
| Giao diện Nhân viên | Mới có `StaffDashboardPage` cũ |
| Đăng ký (OTP email), đăng nhập, Google, đăng xuất, `/me` | **Đã chạy được** |
| Phân quyền `ROLE_CUSTOMER` / `ROLE_STAFF` / `ROLE_ADMIN`, đổi vai trò, khóa tài khoản | **Đã chạy được** (API admin users) |
| Xe, đơn thuê, eKYC/OCR, thanh toán, Cloudinary, báo cáo, nội dung/chính sách | Chưa có |

API hiện có: `POST /api/auth/register/send-otp`, `POST /api/auth/register/verify-otp`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/staff/overview`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/status`.

---

## 2. Phân rã chức năng theo vai trò

Ký hiệu: **Có** = đã có giao diện · **Thiếu** = cần bổ sung giao diện · **Đã chạy** = đã có chức năng.

### 2.1 Chức năng chung & Khách vãng lai (không cần đăng nhập)

| Chức năng | Trang | API | Giao diện |
|---|---|---|---|
| Tìm xe theo tên, loại, giá thuê, thời gian thuê | `/`, `/cars` | `GET /api/cars?q=&type=&brand=&seats=&fuel=&minPrice=&maxPrice=&from=&to=&sort=&page=` | Có (cần thêm ô tìm theo tên và bộ lọc giá thật) |
| Xem danh sách xe | `/cars` | `GET /api/cars` | Có |
| Xem chi tiết xe: giá, ảnh, mô tả, điều kiện thuê, trạng thái | `/cars/:id` | `GET /api/cars/:id`, `GET /api/cars/:id/availability?from=&to=` | Có |
| Xem giá thuê / báo giá theo ngày chọn | `/cars/:id` | `POST /api/bookings/quote` | Có (đang hiện `—`) |
| Xem thông tin liên hệ | `/contact` | `GET /api/content/contact` | **Thiếu** |
| Xem điều kiện, quy định, chính sách thuê | `/guide`, `/policies/:slug` | `GET /api/content/policies`, `GET /api/content/policies/:slug` | Có `/guide` (đang để nội dung cứng) |
| Đăng ký tài khoản | `/register` | API auth sẵn có | Có · **Đã chạy** |
| Hỏi đáp với chatbot: tìm xe, hỏi giá, điều kiện thuê, chính sách | Khung chat nổi trên mọi trang khách | `POST /api/chat/sessions`, `POST /api/chat/sessions/:id/messages` | **Thiếu** |

### 2.2 Khách hàng (`ROLE_CUSTOMER`)

| Chức năng | Trang | API | Giao diện |
|---|---|---|---|
| Đăng nhập / đăng xuất | `/login` | API auth sẵn có | Có · **Đã chạy** |
| Quản lý hồ sơ cá nhân, đổi mật khẩu | `/profile` | `GET/PATCH /api/me/profile`, `PATCH /api/me/password`, `POST /api/me/avatar` | Có |
| Tải CCCD (2 mặt) + GPLX | `/ekyc` | `POST /api/ekyc/submissions` (multipart → Cloudinary) | Có |
| Xem & xác nhận kết quả OCR | `/ekyc/confirm` | `GET /api/ekyc/me`, `PATCH /api/ekyc/submissions/:id/confirm` | Có |
| Đặt xe theo ngày nhận/trả | `/cars/:id` → `/booking/confirm` | `POST /api/bookings` | Có |
| Thanh toán trực tuyến | `/payment` → `/payment/success \| failed` | `POST /api/payments/:bookingId/create`, `GET /api/payments/vnpay/return` | Có |
| Theo dõi trạng thái đơn | `/orders/:id` | `GET /api/bookings/:id` | Có |
| Xem lịch sử thuê | `/orders` (tab Hoàn thành/Đã hủy) | `GET /api/bookings/me?status=` | Có |
| Gửi yêu cầu hủy đơn | `/orders/:id` (modal) | `POST /api/bookings/:id/requests` `{type: CANCEL}` | Có |
| Gửi yêu cầu gia hạn | `/orders/:id` (modal) | `POST /api/bookings/:id/requests` `{type: EXTEND, newEndAt}` | Có |
| Gửi yêu cầu trả xe | `/orders/:id` | `POST /api/bookings/:id/requests` `{type: RETURN}` | **Thiếu** nút + modal |
| Hỏi chatbot về đơn của mình (trạng thái, ngày trả, cách gia hạn), xem lại lịch sử chat, chuyển sang nhân viên | Khung chat | như trên + `GET /api/chat/sessions/me`, `POST /api/chat/sessions/:id/handoff` | **Thiếu** |

### 2.3 Nhân viên (`ROLE_STAFF`)

Đề xuất: dùng chung các trang quản trị (`AdminLayout`) dưới tiền tố `/staff/*`. Thanh menu hiển thị theo vai trò; nhân viên **không** thấy Người dùng, Báo cáo, Nội dung, và không sửa được giá xe.

| Chức năng | Trang | API | Giao diện |
|---|---|---|---|
| Xem danh sách khách hàng | `/staff/customers` | `GET /api/staff/customers?q=&ekycStatus=` | Dùng lại `AdminUsersPage` (chỉ đọc) |
| Kiểm tra & duyệt eKYC | `/staff/ekyc`, `/staff/ekyc/:id` | `GET /api/ekyc/submissions`, `GET /api/ekyc/submissions/:id`, `PATCH /api/ekyc/submissions/:id/review` | Có |
| Quản lý danh sách đơn thuê | `/staff/orders` | `GET /api/bookings?status=&q=&from=&to=` | Có |
| Xác nhận bàn giao xe | `/staff/orders/:id` | `POST /api/bookings/:id/handover` | Có nút, **thiếu** modal biên bản bàn giao |
| Xác nhận khách trả xe | `/staff/orders/:id` (modal) | `POST /api/bookings/:id/return` | Có |
| Duyệt yêu cầu hủy/gia hạn/trả xe | `/staff/orders/:id` | `PATCH /api/booking-requests/:id` `{approve, note}` | **Thiếu** khối danh sách yêu cầu |
| Cập nhật tình trạng xe | `/staff/cars` | `PATCH /api/cars/:id/status` | Dùng lại `AdminCarsPage` (chỉ sửa trạng thái) |
| Hỗ trợ, tư vấn khách hàng | `/staff/support` | `GET /api/support/tickets`, `POST /api/support/tickets/:id/messages` | **Thiếu** |
| Tiếp nhận cuộc chat được chatbot chuyển sang, trả lời trực tiếp, đóng cuộc chat | `/staff/chats`, `/staff/chats/:id` | `GET /api/staff/chats?status=WAITING_STAFF`, `POST /api/staff/chats/:id/assign`, `POST /api/staff/chats/:id/messages`, `POST /api/staff/chats/:id/close` | **Thiếu** |

### 2.4 Quản trị viên (`ROLE_ADMIN`) – có toàn bộ quyền của nhân viên, cộng thêm:

| Chức năng | Trang | API | Giao diện |
|---|---|---|---|
| Quản lý người dùng (tạo nhân viên, khóa/mở) | `/admin/users` | `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id/status` | Có · **Đã chạy** một phần |
| Phân quyền | `/admin/users` | `PATCH /api/admin/users/:id/role` | Có · **Đã chạy** |
| Quản lý xe, loại xe, giá thuê | `/admin/cars`, `/admin/car-types` | `POST/PATCH/DELETE /api/admin/cars`, `POST/DELETE /api/admin/cars/:id/images`, CRUD `/api/admin/car-types` | Có xe, **thiếu** trang loại xe và sửa xe |
| Quản lý trạng thái xe | `/admin/cars` | `PATCH /api/cars/:id/status` | Có |
| Quản lý hồ sơ eKYC | `/admin/ekyc` | như nhân viên + xem lịch sử duyệt | Có |
| Quản lý đơn thuê | `/admin/orders` | như nhân viên + `PATCH /api/admin/bookings/:id` (cưỡng chế hủy) | Có |
| Quản lý thanh toán, giao dịch, hoàn tiền | `/admin/transactions` | `GET /api/admin/payments`, `GET /api/admin/payments/:id`, `POST /api/admin/payments/:id/refund` | Có |
| Báo cáo doanh thu | `/admin/reports`, `/admin` | `GET /api/admin/reports/summary?from=&to=`, `/revenue?groupBy=day\|week\|month`, `/top-cars`, `/by-type` | Có |
| Quản lý nội dung & chính sách | `/admin/content` | CRUD `/api/admin/content/policies`, `PUT /api/admin/content/contact`, `PUT /api/admin/content/faqs` | **Thiếu** |
| Quản lý chatbot: bật/tắt, lời chào, câu hỏi gợi ý, tài liệu kiến thức, xem nhật ký chat và đánh giá | `/admin/chatbot` | `GET/PUT /api/admin/chatbot/settings`, `POST /api/admin/chatbot/reindex`, `GET /api/admin/chatbot/sessions`, `GET /api/admin/chatbot/stats` | **Thiếu** |

---

## 3. Vòng đời nghiệp vụ

### 3.1 Đơn thuê (`bookings.status`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Khách đặt xe
    PENDING_PAYMENT --> PAID: Thanh toán thành công (IPN)
    PENDING_PAYMENT --> CANCELLED: Hết hạn 15 phút / khách hủy
    PAID --> RENTING: Nhân viên bàn giao xe
    PAID --> CANCELLED: Duyệt yêu cầu hủy
    RENTING --> RETURN_REQUESTED: Khách gửi yêu cầu trả xe
    RENTING --> COMPLETED: Nhân viên xác nhận trả xe
    RETURN_REQUESTED --> COMPLETED: Nhân viên xác nhận trả xe
    COMPLETED --> [*]
    CANCELLED --> [*]
```

- Gia hạn **không** đổi trạng thái đơn: duyệt yêu cầu gia hạn sẽ cập nhật `end_at` và tạo khoản thanh toán bổ sung (nếu có).
- Điều kiện đặt xe: eKYC `APPROVED`, xe `AVAILABLE`, khoảng thời gian không trùng đơn khác (`PENDING_PAYMENT`, `PAID`, `RENTING`, `RETURN_REQUESTED`).
- Tiền cọc thu khi nhận xe (đúng như nội dung giao diện); thanh toán trực tuyến chỉ thu tiền thuê và phí giao nhận.

### 3.2 Các trạng thái khác

| Thực thể | Trạng thái |
|---|---|
| Hồ sơ eKYC | `NONE` → `DRAFT` (đã tải, chờ xác nhận OCR) → `PENDING` → `APPROVED` / `REJECTED` (cho phép gửi lại) |
| Xe | `AVAILABLE`, `RENTED`, `MAINTENANCE`, `INACTIVE` |
| Thanh toán | `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED` |
| Yêu cầu từ khách | `PENDING`, `APPROVED`, `REJECTED` |

---

## 4. Thiết kế cơ sở dữ liệu (PostgreSQL)

Giữ nguyên `users`, `pending_registrations`. Thêm các bảng sau (tệp `server/migrations/002_core.sql`):

```mermaid
erDiagram
    users ||--o| customer_profiles : has
    users ||--o{ ekyc_submissions : submits
    car_types ||--o{ cars : groups
    cars ||--o{ car_images : has
    users ||--o{ bookings : rents
    cars ||--o{ bookings : booked
    bookings ||--o{ payments : paid_by
    bookings ||--o{ booking_requests : has
    bookings ||--o{ booking_events : logs
    bookings ||--o| handover_records : pickup_return
    users ||--o{ support_tickets : opens
    support_tickets ||--o{ support_messages : contains
    users ||--o{ chat_sessions : chats
    chat_sessions ||--o{ chat_messages : contains
```

| Bảng | Cột chính |
|---|---|
| `customer_profiles` | `user_id PK FK`, `address`, `date_of_birth`, `avatar_url`, `ekyc_status` |
| `ekyc_submissions` | `id`, `user_id`, `cccd_front_url`, `cccd_back_url`, `license_url` (+ `*_public_id` Cloudinary), `ocr_raw JSONB`, `full_name`, `id_number`, `date_of_birth`, `address`, `license_number`, `license_class`, `license_expiry`, `status`, `reviewed_by`, `reviewed_at`, `reject_reason`, `created_at` |
| `car_types` | `id`, `name` (Sedan, SUV, MPV…), `seats`, `description` |
| `cars` | `id`, `car_type_id`, `brand`, `model`, `name`, `slug UNIQUE`, `license_plate UNIQUE`, `year`, `seats`, `transmission`, `fuel`, `location`, `price_per_day INTEGER`, `deposit_amount INTEGER`, `delivery_fee INTEGER`, `description`, `amenities TEXT[]`, `rental_terms TEXT`, `status`, `created_at`, `updated_at` |
| `car_images` | `id`, `car_id`, `url`, `public_id`, `sort_order`, `is_cover` |
| `bookings` | `id`, `code UNIQUE` (VD `CR2612-0001`), `user_id`, `car_id`, `start_at`, `end_at`, `pickup_type` (`BRANCH`/`DELIVERY`), `pickup_address`, `days`, `price_per_day`, `rental_amount`, `delivery_fee`, `discount`, `total_amount`, `deposit_amount`, `status`, `expires_at`, `created_at` + **ràng buộc chống trùng lịch** (xem bên dưới) |
| `booking_requests` | `id`, `booking_id`, `type` (`CANCEL`/`EXTEND`/`RETURN`), `reason`, `note`, `new_end_at`, `extra_amount`, `status`, `handled_by`, `handled_at`, `created_at` |
| `handover_records` | `booking_id PK`, `pickup_at`, `pickup_odo`, `pickup_fuel`, `pickup_photos JSONB`, `pickup_staff_id`, `return_at`, `return_odo`, `return_fuel`, `return_photos JSONB`, `return_staff_id`, `extra_fees JSONB`, `deposit_refund`, `note` |
| `booking_events` | `id`, `booking_id`, `from_status`, `to_status`, `actor_id`, `note`, `created_at` (dùng cho mục Tiến trình đơn thuê) |
| `payments` | `id`, `booking_id`, `provider` (`VNPAY`/`MOMO`/`ZALOPAY`), `purpose` (`RENTAL`/`EXTENSION`), `txn_ref UNIQUE`, `amount`, `status`, `provider_txn_no`, `response_code`, `raw_response JSONB`, `paid_at`, `refunded_amount`, `created_at` |
| `content_pages` | `slug PK` (`dieu-kien-thue`, `chinh-sach-huy`, `tien-coc`, `bao-mat`, `lien-he`), `title`, `body` (Markdown), `updated_by`, `updated_at` |
| `faqs` | `id`, `question`, `answer`, `sort_order` |
| `support_tickets` / `support_messages` | `id`, `user_id`, `booking_id NULL`, `subject`, `status`, `assigned_to` / `id`, `ticket_id`, `sender_id`, `body`, `created_at` |
| `chat_sessions` | `id UUID`, `user_id NULL` (khách vãng lai = NULL), `guest_token` (cookie ẩn danh), `status` (`BOT`, `WAITING_STAFF`, `STAFF`, `CLOSED`), `assigned_staff_id`, `page_context` (trang đang mở, VD `/cars/mazda-cx5`), `rating`, `created_at`, `last_message_at` |
| `chat_messages` | `id`, `session_id`, `role` (`user`, `assistant`, `staff`, `tool`), `sender_id NULL`, `content`, `tool_name`, `tool_payload JSONB`, `tokens_in`, `tokens_out`, `feedback` (`UP`/`DOWN`), `created_at` |
| `chatbot_settings` | `id = 1`, `enabled`, `greeting`, `suggested_questions TEXT[]`, `system_prompt_extra`, `handoff_hours`, `updated_by`, `updated_at` |
| `knowledge_chunks` | `id`, `source_type` (`policy`, `faq`, `car`), `source_id`, `content`, `embedding VECTOR(768)` (extension `pgvector`), `updated_at` – dùng để chatbot tìm đúng đoạn chính sách hoặc FAQ |

Chống đặt trùng lịch ngay trong database:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (car_id WITH =, tstzrange(start_at, end_at) WITH &&)
  WHERE (status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED'));
```

Chỉ mục: `cars(status, car_type_id, price_per_day)`, `bookings(user_id, status)`, `bookings(car_id, start_at)`, `payments(booking_id)`, `ekyc_submissions(status, created_at)`.

Dữ liệu mẫu ban đầu (seed): 29 xe ứng với ảnh trong `client/src/cars/` (tải lên Cloudinary bằng script `server/scripts/seed-cars.js`). **Giá thuê, biển số và tiền cọc do bạn cung cấp hoặc nhập qua trang Quản lý xe** – không tự đặt số liệu giả.

---

## 5. Quy tắc phân quyền API

| Nhóm API | Khách vãng lai | Khách hàng | Nhân viên | Admin |
|---|:-:|:-:|:-:|:-:|
| `GET /api/cars*`, `/api/content/*`, `POST /api/bookings/quote` | Có | Có | Có | Có |
| `/api/me/*`, `/api/ekyc/me`, `/api/bookings/me`, tạo đơn, thanh toán, gửi yêu cầu | – | Có (chỉ dữ liệu của mình) | – | – |
| Duyệt eKYC, quản lý đơn, bàn giao/trả xe, `PATCH /api/cars/:id/status`, hỗ trợ | – | – | Có | Có |
| `/api/admin/*` (người dùng, phân quyền, CRUD xe/giá, hoàn tiền, báo cáo, nội dung, cấu hình chatbot) | – | – | – | Có |
| Chatbot: hỏi xe, giá, chính sách | Có (giới hạn lượt) | Có | Có | Có |
| Chatbot: tra đơn thuê và eKYC của chính mình | – | Có | – | – |
| `/api/staff/chats*` (tiếp nhận cuộc chat) | – | – | Có | Có |

- Dùng lại middleware `requireAuth` và `requireRole` sẵn có; thêm `requireEkycApproved` cho `POST /api/bookings`.
- Kiểm tra quyền sở hữu: khách chỉ đọc hoặc sửa đơn có `user_id` khớp.
- Mọi thay đổi trạng thái đơn chạy trong transaction và ghi vào `booking_events`.

---

## 6. Tích hợp bên ngoài

### 6.1 Cloudinary (lưu ảnh)
- Server nhận file bằng `multer` (memory, tối đa 5MB, chỉ JPG/PNG) rồi tải lên Cloudinary.
- Thư mục: `carrent/cars/{carId}`, `carrent/ekyc/{userId}` (chế độ `type: 'authenticated'` – ảnh giấy tờ **không** công khai; khi duyệt, server cấp URL có chữ ký, hết hạn sau vài phút).
- Biến môi trường: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

### 6.2 OCR cho eKYC
Danh sách công nghệ chưa chọn dịch vụ OCR. Thiết kế một interface `ocrProvider.extract(images) → {fullName, idNumber, dob, address, licenseNumber, licenseClass}` để thay dịch vụ dễ dàng:
- **FPT.AI eKYC / VNPT eKYC** – nhận diện CCCD/GPLX Việt Nam tốt nhất, có gói dùng thử.
- **Google Cloud Vision** – OCR tổng quát, cần tự tách trường.
- **Chế độ thủ công** (mặc định khi chưa có key): bỏ qua OCR, khách tự nhập các trường trên trang `/ekyc/confirm`.

### 6.3 Thanh toán – VNPay Sandbox (ưu tiên làm trước)
1. `POST /api/payments/:bookingId/create` → tạo bản ghi `payments` (`PENDING`), dựng URL `vpcpay.html` có ký `HMAC-SHA512` (`vnp_TxnRef`, `vnp_Amount ×100`, `vnp_ReturnUrl`, `vnp_IpAddr`, `vnp_ExpireDate`).
2. `GET /api/payments/vnpay/ipn` (server-to-server) → kiểm tra chữ ký và số tiền, cập nhật `payments.status` cùng `bookings.status = PAID` (idempotent).
3. `GET /api/payments/vnpay/return` → chỉ kiểm tra chữ ký rồi chuyển hướng về `/payment/success?booking=…` hoặc `/payment/failed`. **Không** cập nhật trạng thái đơn tại đây.
4. Hoàn tiền: `POST /api/admin/payments/:id/refund` gọi API `refund` của VNPay.
- Biến môi trường: `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL`, `VNPAY_RETURN_URL`, `VNPAY_IPN_URL`, `VNPAY_API_URL`.
- MoMo và ZaloPay dùng chung interface `paymentProvider.createPayment / verifyCallback / refund`, làm sau VNPay.
- Khi chạy ở máy cá nhân, IPN cần URL công khai (ngrok hoặc Cloudflare Tunnel).

### 6.4 Chatbot tư vấn (AI)

Danh sách công nghệ chưa có dịch vụ AI. Đề xuất **Gemini API** (có gói miễn phí, hỗ trợ tiếng Việt và gọi hàm). Thiết kế interface `llmProvider.chat(messages, tools)` để đổi sang OpenAI nếu cần.

**Chatbot làm được gì**

| Nhóm | Ví dụ câu hỏi | Cách trả lời |
|---|---|---|
| Tìm xe | "Xe 7 chỗ dưới 1 triệu, thuê từ 20 đến 22/12" | Gọi hàm `search_cars` → trả về thẻ xe có ảnh, giá, nút **Xem chi tiết** |
| Báo giá, lịch trống | "VF 8 thuê 3 ngày hết bao nhiêu?" | Gọi `check_availability` và `get_quote` → dùng đúng công thức với `/api/bookings/quote` |
| Chính sách, điều kiện | "Hủy trước 1 ngày có được hoàn tiền không?" | Tìm trong `knowledge_chunks` (chính sách và FAQ do admin quản lý) |
| Đơn thuê của tôi (đã đăng nhập) | "Đơn của tôi đã thanh toán chưa?", "Làm sao gia hạn?" | Gọi `get_my_bookings` và `get_my_ekyc_status` → kèm liên kết đến `/orders/:id` |
| Chuyển nhân viên | "Cho tôi gặp nhân viên", hoặc bot không trả lời được | `request_handoff` → phiên chuyển sang `WAITING_STAFF`, nhân viên nhận ở `/staff/chats` |

**Danh sách hàm (tools) chatbot được gọi**: `search_cars`, `get_car_detail`, `check_availability`, `get_quote`, `search_policies`, `get_contact_info`, `get_my_bookings`*, `get_booking_detail`*, `get_my_ekyc_status`*, `request_handoff`. Các hàm có dấu * chỉ dùng được khi đã đăng nhập; server luôn lọc theo `user_id` của phiên, **không** lấy theo tham số do AI đưa vào.

**Luồng xử lý một tin nhắn**

```mermaid
sequenceDiagram
    participant K as Khách (khung chat)
    participant S as Server /api/chat
    participant L as Gemini API
    participant D as PostgreSQL
    K->>S: Tin nhắn + session id
    S->>D: Lưu tin nhắn, lấy 20 tin gần nhất
    S->>L: System prompt + lịch sử + danh sách tools
    L-->>S: Yêu cầu gọi hàm (VD search_cars)
    S->>D: Truy vấn xe / đơn / chính sách
    S->>L: Kết quả hàm
    L-->>S: Câu trả lời (stream)
    S-->>K: Trả từng đoạn qua SSE + thẻ xe / liên kết
    S->>D: Lưu câu trả lời, số token
```

**Quy tắc an toàn và chất lượng**
- Giá, lịch trống và trạng thái đơn **chỉ** lấy từ kết quả hàm; không tìm thấy thì nói rõ và gợi ý liên hệ nhân viên. Không để AI tự đoán số liệu.
- Chatbot không tự tạo đơn, hủy đơn hay thanh toán. Nó chỉ đưa liên kết để khách tự thao tác trên trang có xác nhận.
- Không trả lời câu hỏi ngoài phạm vi thuê xe; không hiển thị số CCCD/GPLX trong chat.
- Coi nội dung khách nhập là dữ liệu, không phải lệnh, để chống prompt injection. API key chỉ nằm ở server.
- Giới hạn lượt: khách vãng lai 20 tin/giờ/IP, khách đăng nhập 60 tin/giờ; mỗi tin tối đa 1.000 ký tự.
- Khi admin sửa chính sách hoặc FAQ, server tự tạo lại `knowledge_chunks` (hoặc admin bấm **Cập nhật kiến thức**).

**Giao diện**
- `ChatWidget` nổi góc phải dưới trên các trang khách, gồm: lời chào, câu hỏi gợi ý, khung tin nhắn, thẻ xe trong câu trả lời, nút Thích/Không thích, nút **Gặp nhân viên**. Trên điện thoại, khung chat mở toàn màn hình.
- Khách vãng lai giữ phiên bằng cookie `guest_token`; khi đăng nhập, phiên được gắn với tài khoản.
- `/staff/chats`: danh sách cuộc chat chờ, xem toàn bộ lịch sử bot đã trả lời, nhận và trả lời trực tiếp. Tin mới nhận qua SSE, hoặc hỏi lại mỗi 5 giây ở bản đầu.
- `/admin/chatbot`: cấu hình, nhật ký chat, tỷ lệ chuyển nhân viên, tỷ lệ đánh giá tốt, các câu bot trả lời sai (bị đánh giá không thích).

### 6.5 Tác vụ định kỳ
- Mỗi phút: hủy các đơn `PENDING_PAYMENT` đã quá `expires_at` (15 phút).
- Mỗi ngày: nhắc lịch nhận/trả xe qua email (dùng `email.js` sẵn có).

---

## 7. Cấu trúc thư mục server đề xuất

`server/src/index.js` hiện dài khoảng 18KB. Nên tách trước khi thêm chức năng:

```
server/
  migrations/001_auth.sql, 002_core.sql, 003_content.sql
  scripts/migrate.js, seed-cars.js
  src/
    index.js                 # khởi tạo app, mount routes
    config/env.js, db.js
    middleware/auth.js       # requireAuth, requireRole, requireEkycApproved
    middleware/upload.js     # multer
    services/cloudinary.js, ocr/, payments/vnpay.js, email.js, pricing.js
    services/chatbot/        # llmProvider.js, tools.js, prompt.js, knowledge.js
    routes/auth.js, cars.js, bookings.js, ekyc.js, payments.js,
           staff.js, admin/*.js, content.js, support.js, chat.js
    jobs/expireBookings.js
```

Phía client: thêm `client/src/lib/api.js` (fetch chung, `credentials: 'include'`), các file `carApi.js`, `bookingApi.js`, `ekycApi.js`, `paymentApi.js`, `adminApi.js`; thay dữ liệu cứng trong `data/cars.js` bằng kết quả API.

---

## 8. Lộ trình triển khai

| Giai đoạn | Nội dung | Kết quả kiểm tra được |
|---|---|---|
| **0. Nền tảng** | Tách `index.js`, hệ thống migration, `lib/api.js`, Cloudinary service | Đăng nhập và đăng ký vẫn chạy như cũ |
| **1. Xe & Nội dung** | Bảng `car_types`, `cars`, `car_images`, `content_pages`; API tìm kiếm và chi tiết; CRUD xe/giá/trạng thái cho admin; trang `/contact`, `/admin/content`; seed 29 xe | Khách vãng lai tìm và lọc xe theo tên, loại, giá, ngày; admin thêm/sửa xe và ảnh |
| **2. Hồ sơ & eKYC** | Hồ sơ cá nhân, đổi mật khẩu, tải giấy tờ, OCR (hoặc nhập tay), duyệt/từ chối | Khách gửi hồ sơ → nhân viên duyệt → trạng thái hiển thị trên `/profile` |
| **3. Đặt xe** | Báo giá, tạo đơn, chống trùng lịch, danh sách và chi tiết đơn, lịch sử | Hai khách không đặt được cùng xe trùng giờ |
| **4. Thanh toán** | VNPay sandbox (create, IPN, return), hết hạn đơn, trang kết quả | Thanh toán bằng thẻ test → đơn chuyển sang `PAID` |
| **5. Vận hành** | Trang `/staff/*`, bàn giao/trả xe, yêu cầu hủy/gia hạn/trả xe, cập nhật tình trạng xe, hỗ trợ khách hàng | Đi hết vòng đời đơn từ đặt đến hoàn thành |
| **6. Quản trị & Báo cáo** | Giao dịch, hoàn tiền, báo cáo doanh thu, dashboard từ số liệu thật | Số liệu dashboard khớp với dữ liệu đơn và giao dịch |
| **7. Chatbot** | Bảng chat, `ChatWidget`, tools tra xe/giá/chính sách, rồi tra đơn của khách, chuyển nhân viên, `/staff/chats`, `/admin/chatbot` | Hỏi "xe 7 chỗ trống cuối tuần" ra đúng xe trong DB; hỏi về đơn người khác bị từ chối |
| **8. Hoàn thiện** | MoMo/ZaloPay, kiểm tra responsive trên điện thoại/máy tính bảng, rate limit, kiểm thử API | – |

---

## 9. Biến môi trường cần thêm (`server/.env.example`)

```
CLIENT_URL=http://localhost:1234
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
OCR_PROVIDER=manual          # manual | fpt | google
FPT_AI_API_KEY=
VNPAY_TMN_CODE=
VNPAY_HASH_SECRET=
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_API_URL=https://sandbox.vnpayment.vn/merchant_webapi/api/transaction
VNPAY_RETURN_URL=http://localhost:4000/api/payments/vnpay/return
VNPAY_IPN_URL=
MOMO_PARTNER_CODE=
MOMO_ACCESS_KEY=
MOMO_SECRET_KEY=
ZALOPAY_APP_ID=
ZALOPAY_KEY1=
ZALOPAY_KEY2=
BOOKING_PAYMENT_TIMEOUT_MINUTES=15
LLM_PROVIDER=gemini          # gemini | openai
GEMINI_API_KEY=
GEMINI_MODEL=
GEMINI_EMBEDDING_MODEL=
CHAT_GUEST_LIMIT_PER_HOUR=20
CHAT_USER_LIMIT_PER_HOUR=60
```

---

## 10. Cần bạn quyết định

1. **Dịch vụ OCR**: FPT.AI, VNPT, Google Vision hay chỉ nhập tay ở giai đoạn đầu?
2. **Giá thuê, biển số, tiền cọc** của 29 xe: bạn cung cấp bảng số liệu, hay nhập dần qua trang Quản lý xe?
3. **Cách tính ngày thuê**: làm tròn theo 24 giờ, hay tính theo ngày lịch? Có tính giá theo giờ không?
4. **Chính sách hủy và hoàn tiền**: hủy trước bao nhiêu giờ thì hoàn bao nhiêu phần trăm?
5. **Hỗ trợ khách hàng**: dùng ticket trong hệ thống (như thiết kế ở trên), hay chỉ hiển thị hotline/Zalo? Nếu dùng chatbot chuyển nhân viên, có thể gộp ticket vào phần chat.
6. **Dịch vụ AI cho chatbot**: Gemini (đề xuất) hay OpenAI? Có cần `pgvector`, hay giai đoạn đầu chỉ tìm chính sách theo từ khóa?
7. **Chatbot cho khách vãng lai**: cho dùng (có giới hạn lượt), hay bắt buộc đăng nhập?
8. **Giờ có nhân viên trực chat**: ngoài giờ này, chatbot sẽ ghi lại yêu cầu để nhân viên phản hồi sau.
