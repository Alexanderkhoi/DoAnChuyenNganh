import { Router } from 'express';
import { randomInt } from 'node:crypto';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { createNotification } from '../services/notify.js';
import { sendWalletOtp } from '../email.js';

const router = Router();

router.get('/wallets', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, provider, account_identifier, account_name, is_verified, linked_at FROM user_linked_wallets WHERE user_id = $1 ORDER BY linked_at DESC',
    [req.user.id],
  );
  return res.json({ wallets: rows });
});

router.post('/wallets/request-otp', requireAuth, async (req, res) => {
  const provider = String(req.body.provider || 'MOMO').toUpperCase();
  const accountIdentifier = String(req.body.accountIdentifier || '').trim();
  const accountName = String(req.body.accountName || req.user.full_name || '').trim();
  if (!['MOMO', 'VNPAY', 'ZALOPAY', 'VIETQR'].includes(provider)) {
    return res.status(400).json({ message: 'Loại ví không hợp lệ.' });
  }
  if (!accountIdentifier) return res.status(400).json({ message: 'Vui lòng nhập số điện thoại / số tài khoản ví.' });

  const otpCode = String(randomInt(100000, 999999));
  const { rows } = await pool.query(
    `INSERT INTO wallet_otp_sessions (user_id, provider, account_identifier, account_name, otp_code, expires_at)
     VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '2 minutes')
     RETURNING id, provider, account_identifier, expires_at`,
    [req.user.id, provider, accountIdentifier, accountName, otpCode],
  );

  try {
    await sendWalletOtp(req.user.email, otpCode, { provider, accountIdentifier });
  } catch (err) {
    await pool.query('DELETE FROM wallet_otp_sessions WHERE id = $1', [rows[0].id]).catch(() => {});
    console.error('Wallet OTP email error:', err.message);
    return res.status(503).json({ message: 'Không thể gửi mã OTP về email. Vui lòng kiểm tra cấu hình SMTP.' });
  }

  return res.status(201).json({
    session: rows[0],
    message: `Đã gửi mã OTP về email ${req.user.email}. Mã có hiệu lực trong 2 phút.`,
  });
});

router.post('/wallets/verify-otp', requireAuth, async (req, res) => {
  const sessionId = Number(req.body.sessionId);
  const otpCode = String(req.body.otpCode || '').trim();
  const sRes = await pool.query('SELECT * FROM wallet_otp_sessions WHERE id = $1 AND user_id = $2', [sessionId, req.user.id]);
  const session = sRes.rows[0];
  if (!session) return res.status(404).json({ message: 'Không tìm thấy phiên xác thực ví.' });
  if (new Date(session.expires_at) < new Date()) {
    return res.status(410).json({ message: 'Mã OTP liên kết ví đã hết hạn (quá 2 phút).' });
  }
  if (session.otp_code !== otpCode) {
    return res.status(400).json({ message: 'Mã OTP không chính xác.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO user_linked_wallets (id, user_id, provider, account_identifier, account_name, is_verified, linked_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, TRUE, NOW())
     ON CONFLICT (user_id, provider) DO UPDATE SET account_identifier = EXCLUDED.account_identifier, account_name = EXCLUDED.account_name, is_verified = TRUE, linked_at = NOW()
     RETURNING *`,
    [req.user.id, session.provider, session.account_identifier, session.account_name],
  );
  await pool.query('DELETE FROM wallet_otp_sessions WHERE id = $1', [sessionId]);
  await createNotification(req.user.id, 'Liên kết ví thành công', `Đã liên kết ví ${session.provider} (${session.account_identifier}).`, 'WALLET');
  return res.status(201).json({ wallet: rows[0] });
});

router.delete('/wallets/:id', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM user_linked_wallets WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  return res.json({ ok: true });
});

export default router;
