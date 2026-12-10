-- ============================================================================
-- CARRENT AI - FULL POSTGRESQL SCHEMA (24 Active Tables)
-- Service area: Da Nang & Quang Nam
-- Safe to run multiple times (IF NOT EXISTS / ON CONFLICT DO NOTHING)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. TAI KHOAN, PHAN QUYEN & XAC THUC eKYC (4 bang)
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'ROLE_CUSTOMER',
  address VARCHAR(255),
  avatar_url TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  bank_account_name VARCHAR(100),
  bank_account_no VARCHAR(50),
  bank_name VARCHAR(100),
  bank_qr_url TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pending_registrations (
  email TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  resend_after TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  address TEXT DEFAULT '',
  date_of_birth DATE,
  avatar_url TEXT DEFAULT '',
  ekyc_status VARCHAR(20) NOT NULL DEFAULT 'NONE',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ekyc_submissions (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cccd_front_url TEXT NOT NULL DEFAULT '',
  cccd_back_url TEXT NOT NULL DEFAULT '',
  license_url TEXT NOT NULL DEFAULT '',
  cccd_front_public_id TEXT DEFAULT '',
  cccd_back_public_id TEXT DEFAULT '',
  license_public_id TEXT DEFAULT '',
  ocr_raw JSONB DEFAULT '{}'::jsonb,
  full_name TEXT DEFAULT '',
  id_number TEXT DEFAULT '',
  date_of_birth DATE,
  address TEXT DEFAULT '',
  license_number TEXT DEFAULT '',
  license_class VARCHAR(20) DEFAULT '',
  license_expiry DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  reject_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ekyc_sub_status_created ON ekyc_submissions(status, created_at DESC);

-- ============================================================================
-- 2. QUAN LY XE & DANH GIA (4 bang)
-- ============================================================================

CREATE TABLE IF NOT EXISTS vehicle_types (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  seats INTEGER NOT NULL DEFAULT 5,
  description TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS vehicles (
  id BIGSERIAL PRIMARY KEY,
  vehicle_type_id BIGINT REFERENCES vehicle_types(id) ON DELETE SET NULL,
  brand VARCHAR(60) NOT NULL,
  model VARCHAR(100) NOT NULL,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  license_plate VARCHAR(30) UNIQUE,
  year INTEGER NOT NULL DEFAULT 2024,
  seats INTEGER NOT NULL DEFAULT 5,
  transmission VARCHAR(40) NOT NULL DEFAULT 'Số tự động',
  fuel VARCHAR(40) NOT NULL DEFAULT 'Xăng',
  location TEXT NOT NULL DEFAULT 'Hải Châu, Đà Nẵng',
  price_per_day INTEGER NOT NULL DEFAULT 0,
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  amenities TEXT[] NOT NULL DEFAULT ARRAY[
    'Điều hòa', 'Bluetooth', 'Camera lùi', 'Định vị GPS', 'Cổng sạc USB', 'Túi khí an toàn'
  ],
  rental_terms TEXT DEFAULT 'Có GPLX ô tô còn hiệu lực và hoàn tất xác thực eKYC trước khi nhận xe.',
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_filter ON vehicles(status, vehicle_type_id, price_per_day);

CREATE TABLE IF NOT EXISTS vehicle_images (
  id BIGSERIAL PRIMARY KEY,
  vehicle_id BIGINT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  public_id TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE
);

-- ============================================================================
-- 3. DON THUE, BAN GIAO, YEU CAU & KHUYEN MAI (5 bang)
-- ============================================================================

CREATE TABLE IF NOT EXISTS promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  promo_code VARCHAR(30) NOT NULL UNIQUE,
  discount_percent INTEGER NOT NULL,
  max_discount_amount NUMERIC(12,2),
  min_booking_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rental_orders (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id BIGINT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  pickup_type VARCHAR(20) NOT NULL DEFAULT 'BRANCH',
  pickup_address TEXT DEFAULT '',
  days INTEGER NOT NULL DEFAULT 1,
  price_per_day INTEGER NOT NULL DEFAULT 0,
  rental_amount INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  promo_code VARCHAR(30) DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT',
  note TEXT DEFAULT '',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_status ON rental_orders(user_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_vehicle_start ON rental_orders(vehicle_id, start_at);

CREATE TABLE IF NOT EXISTS order_requests (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES rental_orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  reason TEXT DEFAULT '',
  note TEXT DEFAULT '',
  new_end_at TIMESTAMPTZ,
  extra_amount INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  handled_by UUID REFERENCES users(id),
  handled_at TIMESTAMPTZ,
  admin_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_handovers (
  order_id BIGINT PRIMARY KEY REFERENCES rental_orders(id) ON DELETE CASCADE,
  pickup_at TIMESTAMPTZ,
  pickup_odo INTEGER,
  pickup_fuel VARCHAR(30),
  pickup_notes TEXT DEFAULT '',
  pickup_staff_id UUID REFERENCES users(id),
  return_at TIMESTAMPTZ,
  return_odo INTEGER,
  return_fuel VARCHAR(30),
  return_cleanliness VARCHAR(60),
  extra_fees JSONB DEFAULT '[]'::jsonb,
  extra_fee_total INTEGER NOT NULL DEFAULT 0,
  deposit_refund INTEGER NOT NULL DEFAULT 0,
  return_notes TEXT DEFAULT '',
  return_staff_id UUID REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES rental_orders(id) ON DELETE CASCADE,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  actor_id UUID REFERENCES users(id),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id BIGINT REFERENCES vehicles(id) ON DELETE CASCADE,
  order_id BIGINT REFERENCES rental_orders(id) ON DELETE SET NULL,
  parent_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  author_name VARCHAR(100),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. THANH TOAN, VI LIEN KET & THONG BAO (4 bang)
-- ============================================================================

CREATE TABLE IF NOT EXISTS payment_transactions (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES rental_orders(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL DEFAULT 'VNPAY',
  purpose VARCHAR(20) NOT NULL DEFAULT 'RENTAL',
  txn_ref VARCHAR(60) NOT NULL UNIQUE,
  amount INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  provider_txn_no TEXT DEFAULT '',
  response_code VARCHAR(20) DEFAULT '',
  raw_response JSONB DEFAULT '{}'::jsonb,
  paid_at TIMESTAMPTZ,
  refunded_amount INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_tx_order ON payment_transactions(order_id);

CREATE TABLE IF NOT EXISTS user_linked_wallets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL,
  account_identifier VARCHAR(100) NOT NULL,
  account_name VARCHAR(100),
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, provider)
);

CREATE TABLE IF NOT EXISTS wallet_otp_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL,
  account_identifier VARCHAR(100) NOT NULL,
  account_name VARCHAR(100) NOT NULL,
  otp_code VARCHAR(10) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  notification_type VARCHAR(30) NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 5. NOI DUNG, HO TRO KHACH HANG & CHATBOT AI (7 bang)
-- ============================================================================

CREATE TABLE IF NOT EXISTS content_pages (
  slug VARCHAR(60) PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faqs (
  id BIGSERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  order_id BIGINT REFERENCES rental_orders(id) ON DELETE SET NULL,
  name TEXT DEFAULT '',
  email TEXT DEFAULT '',
  subject TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id),
  sender_role VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER',
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id BIGSERIAL PRIMARY KEY,
  public_id VARCHAR(64) NOT NULL UNIQUE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  guest_token VARCHAR(64),
  status VARCHAR(20) NOT NULL DEFAULT 'BOT',
  assigned_staff_id UUID REFERENCES users(id),
  page_context TEXT DEFAULT '/',
  rating SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY,
  session_id BIGINT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  sender_id UUID REFERENCES users(id),
  content TEXT NOT NULL,
  tool_name VARCHAR(60),
  tool_payload JSONB,
  feedback VARCHAR(10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chatbot_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  greeting TEXT NOT NULL DEFAULT 'Xin chào! Tôi là trợ lý CARRENT AI. Tôi có thể giúp bạn tìm xe, xem giá hoặc tra cứu chính sách thuê xe.',
  suggested_questions TEXT[] NOT NULL DEFAULT ARRAY[
    'Tìm xe 7 chỗ còn trống',
    'Điều kiện thuê xe cần những gì?',
    'Kiểm tra đơn thuê của tôi',
    'Tôi muốn gặp nhân viên hỗ trợ'
  ],
  system_prompt_extra TEXT DEFAULT '',
  handoff_hours TEXT DEFAULT '07:00 - 22:00 hàng ngày',
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO chatbot_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
