import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { saveUploadedImage } from '../services/storage.js';
import { extractOcrFromDocuments } from '../services/ocr.js';
import { createNotification } from '../services/notify.js';

const router = Router();

router.get('/ekyc/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM ekyc_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [req.user.id],
  );
  return res.json({ submission: rows[0] || null });
});

router.post(
  '/ekyc/submissions',
  requireAuth,
  uploadImage.fields([
    { name: 'cccdFront', maxCount: 1 },
    { name: 'cccdBack', maxCount: 1 },
    { name: 'license', maxCount: 1 },
  ]),
  async (req, res) => {
    const files = req.files || {};
    const cccdFrontFile = files.cccdFront?.[0];
    const cccdBackFile = files.cccdBack?.[0];
    const licenseFile = files.license?.[0];
    if (!cccdFrontFile || !cccdBackFile || !licenseFile) {
      return res.status(400).json({ message: 'Vui lòng tải đủ 3 ảnh: CCCD mặt trước, CCCD mặt sau và GPLX.' });
    }

    const ocr = await extractOcrFromDocuments({
      cccdFrontBuffer: cccdFrontFile.buffer,
      cccdFrontMime: cccdFrontFile.mimetype,
      cccdBackBuffer: cccdBackFile.buffer,
      cccdBackMime: cccdBackFile.mimetype,
      licenseBuffer: licenseFile.buffer,
      licenseMime: licenseFile.mimetype,
    });

    if (ocr.validation) {
      const fieldErrors = {};
      if (!ocr.validation.isCccdFront) {
        fieldErrors.cccdFront =
          ocr.validation.cccdFrontReason || 'Ảnh không phải mặt trước Căn cước công dân (CCCD).';
      }
      if (!ocr.validation.isCccdBack) {
        fieldErrors.cccdBack =
          ocr.validation.cccdBackReason || 'Ảnh không phải mặt sau Căn cước công dân (CCCD).';
      }
      if (!ocr.validation.isLicense) {
        fieldErrors.license =
          ocr.validation.licenseReason || 'Ảnh không phải mặt trước Giấy phép lái xe (GPLX).';
      }
      if (Object.keys(fieldErrors).length > 0) {
        return res.status(400).json({
          message: 'Một hoặc nhiều ảnh tải lên không phải giấy tờ CCCD / GPLX hợp lệ. Vui lòng kiểm tra lại.',
          fieldErrors,
        });
      }
    }

    const [upFront, upBack, upLicense] = await Promise.all([
      saveUploadedImage(cccdFrontFile, `ekyc/${req.user.id}`),
      saveUploadedImage(cccdBackFile, `ekyc/${req.user.id}`),
      saveUploadedImage(licenseFile, `ekyc/${req.user.id}`),
    ]);

    const code = `EK-${String(Date.now()).slice(-6)}`;
    const { rows } = await pool.query(
      `INSERT INTO ekyc_submissions
       (code, user_id, cccd_front_url, cccd_back_url, license_url, cccd_front_public_id, cccd_back_public_id, license_public_id,
        ocr_raw, full_name, id_number, date_of_birth, address, license_number, license_class, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'DRAFT')
       RETURNING *`,
      [
        code,
        req.user.id,
        upFront.url,
        upBack.url,
        upLicense.url,
        upFront.publicId,
        upBack.publicId,
        upLicense.publicId,
        JSON.stringify(ocr.raw || {}),
        ocr.fullName || req.user.full_name || '',
        ocr.idNumber || '',
        ocr.dateOfBirth || null,
        ocr.address || '',
        ocr.licenseNumber || '',
        ocr.licenseClass || 'B2',
      ],
    );

    return res.status(201).json({ submission: rows[0] });
  },
);

router.patch('/ekyc/submissions/:id/confirm', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const fullName = String(req.body.fullName || '').trim();
  const idNumber = String(req.body.idNumber || '').trim();
  const dateOfBirth = req.body.dateOfBirth || null;
  const address = String(req.body.address || '').trim();
  const licenseNumber = String(req.body.licenseNumber || '').trim();
  const licenseClass = String(req.body.licenseClass || '').trim();

  if (!fullName || !idNumber || !licenseNumber) {
    return res.status(400).json({ message: 'Vui lòng điền đầy đủ Họ tên, Số CCCD và Số GPLX.' });
  }

  const { rows } = await pool.query(
    `UPDATE ekyc_submissions
     SET full_name = $3, id_number = $4, date_of_birth = $5, address = $6, license_number = $7, license_class = $8, status = 'PENDING'
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [id, req.user.id, fullName, idNumber, dateOfBirth, address, licenseNumber, licenseClass],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy hồ sơ eKYC.' });

  await pool.query(
    `INSERT INTO customer_profiles (user_id, ekyc_status, updated_at)
     VALUES ($1, 'PENDING', NOW())
     ON CONFLICT (user_id) DO UPDATE SET ekyc_status = 'PENDING', updated_at = NOW()`,
    [req.user.id],
  );

  await createNotification(
    req.user.id,
    'Đã gửi hồ sơ eKYC',
    `Hồ sơ ${rows[0].code} đã được tiếp nhận và đang chờ kiểm duyệt.`,
    'EKYC',
  );

  return res.json({ submission: rows[0] });
});

router.get('/ekyc/submissions', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const status = String(req.query.status || '').toUpperCase();
  const q = String(req.query.q || '').trim();
  const conditions = [`e.status <> 'DRAFT'`];
  const params = [];
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(e.full_name ILIKE $${params.length} OR e.code ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }

  const [listRes, statsRes] = await Promise.all([
    pool.query(
      `SELECT e.*, u.email AS user_email
       FROM ekyc_submissions e
       JOIN users u ON u.id = e.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.created_at DESC`,
      params,
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status <> 'DRAFT')::int AS total,
         COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
         COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved,
         COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected
       FROM ekyc_submissions`,
    ),
  ]);

  return res.json({ submissions: listRes.rows, stats: statsRes.rows[0] });
});

router.get('/ekyc/submissions/:id', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT e.*, u.email AS user_email, r.full_name AS reviewer_name
     FROM ekyc_submissions e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN users r ON r.id = e.reviewed_by
     WHERE e.id = $1`,
    [Number(req.params.id)],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy hồ sơ eKYC.' });
  return res.json({ submission: rows[0] });
});

router.patch('/ekyc/submissions/:id/review', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const decision = String(req.body.decision || '').toUpperCase();
  const rejectReason = String(req.body.rejectReason || '').trim();
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    return res.status(400).json({ message: 'Quyết định duyệt không hợp lệ.' });
  }
  if (decision === 'REJECTED' && !rejectReason) {
    return res.status(400).json({ message: 'Vui lòng nhập lý do từ chối.' });
  }

  const { rows } = await pool.query(
    `UPDATE ekyc_submissions
     SET status = $2, reject_reason = $3, reviewed_by = $4, reviewed_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [Number(req.params.id), decision, decision === 'REJECTED' ? rejectReason : '', req.user.id],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy hồ sơ eKYC.' });

  await pool.query(
    `INSERT INTO customer_profiles (user_id, ekyc_status, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id) DO UPDATE SET ekyc_status = EXCLUDED.ekyc_status, updated_at = NOW()`,
    [rows[0].user_id, decision],
  );

  await createNotification(
    rows[0].user_id,
    decision === 'APPROVED' ? 'Hồ sơ eKYC đã được duyệt' : 'Hồ sơ eKYC bị từ chối',
    decision === 'APPROVED' ? 'Bạn đã đủ điều kiện đặt xe trực tuyến.' : `Lý do: ${rejectReason}`,
    'EKYC',
  );

  return res.json({ submission: rows[0] });
});

export default router;
