import jwt from 'jsonwebtoken';
import { pool } from '../db.js';

export function publicUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role || 'ROLE_CUSTOMER',
    isActive: row.is_active !== false,
  };
}

export function getSessionCookieOptions(maxAge) {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAMESITE || 'lax';
  const secure =
    sameSite === 'none'
      ? true
      : process.env.COOKIE_SECURE !== undefined
        ? process.env.COOKIE_SECURE === 'true'
        : isProd;
  return {
    httpOnly: true,
    sameSite,
    secure,
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setSession(res, user, remember = false) {
  const days = remember ? 30 : 7;
  const token = jwt.sign(
    { sub: String(user.id), role: user.role || 'ROLE_CUSTOMER' },
    process.env.JWT_SECRET,
    { expiresIn: `${days}d` },
  );
  res.cookie('carent_session', token, getSessionCookieOptions(days * 24 * 60 * 60 * 1000));
}

export async function findSessionUser(req) {
  try {
    const token = req.cookies?.carent_session;
    if (!token) return null;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await pool.query(
      'SELECT id, full_name, email, phone, role, is_active FROM users WHERE id = $1',
      [payload.sub],
    );
    if (!rows[0] || rows[0].is_active === false) return null;
    return rows[0];
  } catch {
    return null;
  }
}

export async function optionalAuth(req, _res, next) {
  req.user = await findSessionUser(req);
  return next();
}

export async function requireAuth(req, res, next) {
  const user = await findSessionUser(req);
  if (!user) return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
  req.user = user;
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Bạn không có quyền truy cập chức năng này.' });
    }
    return next();
  };
}

export async function requireEkycApproved(req, res, next) {
  const { rows } = await pool.query(
    `SELECT status FROM ekyc_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [req.user.id],
  );
  if (rows[0]?.status !== 'APPROVED') {
    return res.status(403).json({
      message: 'Bạn cần hoàn tất và được duyệt hồ sơ eKYC trước khi đặt xe.',
      code: 'EKYC_REQUIRED',
    });
  }
  return next();
}
