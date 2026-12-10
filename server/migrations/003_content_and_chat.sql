CREATE TABLE IF NOT EXISTS content_pages (
  slug VARCHAR(60) PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  updated_by {{USER_ID_TYPE}} REFERENCES users(id),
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
  user_id {{USER_ID_TYPE}} REFERENCES users(id) ON DELETE SET NULL,
  order_id BIGINT REFERENCES rental_orders(id) ON DELETE SET NULL,
  name TEXT DEFAULT '',
  email TEXT DEFAULT '',
  subject TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
  assigned_to {{USER_ID_TYPE}} REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id {{USER_ID_TYPE}} REFERENCES users(id),
  sender_role VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER',
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id BIGSERIAL PRIMARY KEY,
  public_id VARCHAR(64) NOT NULL UNIQUE,
  user_id {{USER_ID_TYPE}} REFERENCES users(id) ON DELETE SET NULL,
  guest_token VARCHAR(64),
  status VARCHAR(20) NOT NULL DEFAULT 'BOT',
  assigned_staff_id {{USER_ID_TYPE}} REFERENCES users(id),
  page_context TEXT DEFAULT '/',
  rating SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY,
  session_id BIGINT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  sender_id {{USER_ID_TYPE}} REFERENCES users(id),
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
  updated_by {{USER_ID_TYPE}} REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO chatbot_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
