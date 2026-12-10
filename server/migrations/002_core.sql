CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id {{USER_ID_TYPE}} PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  address TEXT DEFAULT '',
  date_of_birth DATE,
  avatar_url TEXT DEFAULT '',
  ekyc_status VARCHAR(20) NOT NULL DEFAULT 'NONE',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ekyc_submissions (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  user_id {{USER_ID_TYPE}} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  reviewed_by {{USER_ID_TYPE}} REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  reject_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ekyc_sub_status_created ON ekyc_submissions(status, created_at DESC);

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
  amenities TEXT[] NOT NULL DEFAULT ARRAY['Điều hòa', 'Bluetooth', 'Camera lùi', 'Định vị GPS', 'Cổng sạc USB', 'Túi khí an toàn'],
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

CREATE TABLE IF NOT EXISTS rental_orders (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  user_id {{USER_ID_TYPE}} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  user_id {{USER_ID_TYPE}} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  reason TEXT DEFAULT '',
  note TEXT DEFAULT '',
  new_end_at TIMESTAMPTZ,
  extra_amount INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  handled_by {{USER_ID_TYPE}} REFERENCES users(id),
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
  pickup_staff_id {{USER_ID_TYPE}} REFERENCES users(id),
  return_at TIMESTAMPTZ,
  return_odo INTEGER,
  return_fuel VARCHAR(30),
  return_cleanliness VARCHAR(60),
  extra_fees JSONB DEFAULT '[]'::jsonb,
  extra_fee_total INTEGER NOT NULL DEFAULT 0,
  deposit_refund INTEGER NOT NULL DEFAULT 0,
  return_notes TEXT DEFAULT '',
  return_staff_id {{USER_ID_TYPE}} REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES rental_orders(id) ON DELETE CASCADE,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  actor_id {{USER_ID_TYPE}} REFERENCES users(id),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
