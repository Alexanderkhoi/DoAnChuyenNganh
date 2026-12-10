import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { pool } from '../db.js';
import { sendRegistrationOtp } from '../email.js';
import { findSessionUser, getSessionCookieOptions, publicUser, requireAuth, setSession } from '../middleware/auth.js';

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function passwordPolicyError(password) {
  if (!password.trim()) return 'Mật khẩu không được để trống.';
  if (password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự.';
  if (!/\p{Lu}/u.test(password)) return 'Mật khẩu cần có ít nhất một chữ hoa.';
  if (!/[^\p{L}\p{N}\s]/u.test(password)) return 'Mật khẩu cần có ít nhất một ký tự đặc biệt.';
  return '';
}

function hashOtp(email, code) {
  if (!process.env.OTP_SECRET || process.env.OTP_SECRET.includes('replace-with')) {
    const error = new Error('OTP_SECRET_NOT_CONFIGURED');
    error.code = 'OTP_SECRET_NOT_CONFIGURED';
    throw error;
  }
  return createHmac('sha256', process.env.OTP_SECRET).update(`${email}:${code}`).digest('hex');
}

function registrationInput(body = {}) {
  const fullName = String(body.fullName || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const password = String(body.password || '');
  if (fullName.length < 2) return { error: 'Họ và tên cần có ít nhất 2 ký tự.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Email chưa đúng định dạng.' };
  if (!/^\+?[0-9\s().-]{8,20}$/.test(phone)) return { error: 'Số điện thoại chưa đúng định dạng.' };
  const passwordError = passwordPolicyError(password);
  if (passwordError) return { error: passwordError };
  return { fullName, email, phone, password };
}

router.post('/auth/register/send-otp', async (req, res) => {
  const input = registrationInput(req.body);
  if (input.error) return res.status(400).json({ message: input.error });
  const { fullName, email, phone, password } = input;

  try {
    const existing = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (existing.rowCount) return res.status(409).json({ message: 'Email này đã được đăng ký.' });
    const pending = await pool.query('SELECT resend_after FROM pending_registrations WHERE email = $1', [email]);
    if (pending.rows[0] && new Date(pending.rows[0].resend_after) > new Date()) {
      return res.status(429).json({ message: 'Vui lòng đợi 60 giây rồi yêu cầu gửi mã mới.' });
    }
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const otpHash = hashOtp(email, code);
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO pending_registrations (email,full_name,phone,password_hash,otp_hash,expires_at,resend_after,attempts)
       VALUES ($1,$2,$3,$4,$5,NOW() + INTERVAL '10 minutes',NOW() + INTERVAL '60 seconds',0)
       ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name, phone=EXCLUDED.phone,
       password_hash=EXCLUDED.password_hash, otp_hash=EXCLUDED.otp_hash,
       expires_at=EXCLUDED.expires_at, resend_after=EXCLUDED.resend_after, attempts=0, created_at=NOW()`,
      [email, fullName, phone, passwordHash, otpHash],
    );
    try {
      await sendRegistrationOtp(email, code);
      return res.json({ message: 'Mã xác nhận đã được gửi đến email của bạn.' });
    } catch (error) {
      await pool.query('DELETE FROM pending_registrations WHERE email = $1 AND otp_hash = $2', [email, otpHash]);
      if (error.code === 'SMTP_NOT_CONFIGURED') {
        return res.status(503).json({ message: 'Chưa cấu hình SMTP. Hãy điền SMTP_* trong server/.env.' });
      }
      return res.status(502).json({ message: 'Không gửi được email OTP.' });
    }
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Email này đã được đăng ký.' });
    return res.status(error.code === 'OTP_SECRET_NOT_CONFIGURED' ? 503 : 500).json({ message: error.message });
  }
});

router.post('/auth/register/verify-otp', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Email chưa đúng định dạng.' });
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ message: 'Nhập mã OTP gồm 6 chữ số.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const pending = await client.query('SELECT * FROM pending_registrations WHERE email = $1 FOR UPDATE', [email]);
    const record = pending.rows[0];
    if (!record) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu đăng ký.' });
    }
    if (new Date(record.expires_at) <= new Date()) {
      await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
      await client.query('COMMIT');
      return res.status(410).json({ message: 'Mã OTP đã hết hạn.' });
    }
    if (record.attempts >= 5) {
      await client.query('COMMIT');
      return res.status(429).json({ message: 'Bạn đã nhập sai mã nhiều lần.' });
    }
    const expected = Buffer.from(record.otp_hash, 'hex');
    const received = Buffer.from(hashOtp(email, code), 'hex');
    if (!timingSafeEqual(expected, received)) {
      const attempts = record.attempts + 1;
      await client.query('UPDATE pending_registrations SET attempts = $2 WHERE email = $1', [email, attempts]);
      await client.query('COMMIT');
      return res.status(400).json({ message: `Mã OTP chưa đúng. Còn ${5 - attempts} lượt thử.` });
    }

    const created = await client.query(
      'INSERT INTO users (full_name,email,phone,password_hash) VALUES ($1,$2,$3,$4) RETURNING id,full_name,email,phone,role,is_active',
      [record.full_name, record.email, record.phone, record.password_hash],
    );
    await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
    await client.query('COMMIT');
    setSession(res, created.rows[0]);
    return res.status(201).json({ user: publicUser(created.rows[0]) });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return res.status(500).json({ message: error.message });
  } finally {
    client.release();
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Email chưa đúng định dạng.' });
    const passwordError = passwordPolicyError(password);
    if (passwordError) return res.status(400).json({ message: passwordError });
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!rows[0]?.password_hash || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu chưa đúng.' });
    }
    if (rows[0].is_active === false) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị vô hiệu hóa.' });
    }
    setSession(res, rows[0], Boolean(req.body.remember));
    return res.json({ user: publicUser(rows[0]) });
  } catch (error) {
    return res.status(500).json({ message: 'Không thể đăng nhập lúc này.' });
  }
});

async function verifyGoogleProfile({ credential, accessToken }) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (credential) {
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
      return ticket.getPayload();
    } catch (err) {
      // Fallback to Google's tokeninfo endpoint when container/host clock skew triggers iat/exp rejection
      const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`verifyIdToken (${err?.message || 'failed'}) & tokeninfo (${res.status}): ${body}`);
      }
      const payload = await res.json();
      if (payload.aud !== clientId && payload.azp !== clientId) {
        throw new Error(`Google token audience mismatch: ${payload.aud}`);
      }
      return payload;
    }
  }
  if (accessToken) {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Google userinfo failed (${res.status})`);
    }
    return res.json();
  }
  return null;
}

router.post('/auth/google', async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ message: 'Chưa cấu hình GOOGLE_CLIENT_ID.' });
  const credential = req.body.credential || req.body.idToken;
  const accessToken = req.body.accessToken;
  if (!credential && !accessToken) return res.status(400).json({ message: 'Thiếu thông tin Google.' });

  try {
    const profile = await verifyGoogleProfile({ credential, accessToken });
    const emailVerified = profile?.email_verified === true || profile?.email_verified === 'true';
    if (!profile?.email || !emailVerified) return res.status(401).json({ message: 'Google chưa xác minh email.' });

    const { rows } = await pool.query(
      `INSERT INTO users (full_name, email, google_id) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET google_id = COALESCE(users.google_id, EXCLUDED.google_id)
       RETURNING id, full_name, email, phone, role, is_active`,
      [profile.name || profile.email.split('@')[0], profile.email.toLowerCase(), profile.sub],
    );
    if (rows[0].is_active === false) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị vô hiệu hóa.' });
    }
    await pool.query(
      `INSERT INTO customer_profiles (user_id, ekyc_status) VALUES ($1, 'NONE') ON CONFLICT (user_id) DO NOTHING`,
      [rows[0].id],
    );
    setSession(res, rows[0]);
    return res.json({ user: publicUser(rows[0]) });
  } catch (err) {
    console.error('Google auth verification failed:', err?.message || err);
    return res.status(401).json({ message: 'Không xác minh được Google token.' });
  }
});

router.get('/auth/me', async (req, res) => {
  const user = await findSessionUser(req);
  return user ? res.json({ user: publicUser(user) }) : res.status(401).json({ message: 'Chưa đăng nhập.' });
});

router.post('/auth/logout', (_req, res) => {
  res.clearCookie('carent_session', getSessionCookieOptions());
  return res.json({ ok: true });
});

router.get('/me/profile', requireAuth, async (req, res) => {
  const [profileRes, ekycRes] = await Promise.all([
    pool.query('SELECT address, date_of_birth, avatar_url, ekyc_status FROM customer_profiles WHERE user_id = $1', [req.user.id]),
    pool.query('SELECT status FROM ekyc_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [req.user.id]),
  ]);
  const profile = profileRes.rows[0] || {};
  return res.json({
    profile: {
      ...publicUser(req.user),
      address: profile.address || '',
      dateOfBirth: profile.date_of_birth || null,
      avatarUrl: profile.avatar_url || '',
      ekycStatus: ekycRes.rows[0]?.status || profile.ekyc_status || 'NONE',
    },
  });
});

router.patch('/me/profile', requireAuth, async (req, res) => {
  const fullName = String(req.body.fullName || '').trim();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();
  if (fullName.length < 2) return res.status(400).json({ message: 'Họ và tên cần có ít nhất 2 ký tự.' });

  await pool.query('UPDATE users SET full_name = $2, phone = $3 WHERE id = $1', [req.user.id, fullName, phone]);
  await pool.query(
    `INSERT INTO customer_profiles (user_id, address, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id) DO UPDATE SET address = EXCLUDED.address, updated_at = NOW()`,
    [req.user.id, address],
  );
  return res.json({ message: 'Cập nhật thông tin thành công.' });
});

router.patch('/me/password', requireAuth, async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const err = passwordPolicyError(newPassword);
  if (err) return res.status(400).json({ message: err });

  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (rows[0]?.password_hash) {
    const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!ok) return res.status(400).json({ message: 'Mật khẩu hiện tại chưa đúng.' });
  }
  const nextHash = await bcrypt.hash(newPassword, 12);
  await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, nextHash]);
  return res.json({ message: 'Đổi mật khẩu thành công.' });
});

export default router;
