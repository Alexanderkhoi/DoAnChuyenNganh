import { pool } from '../../db.js';
import { calculateQuote } from '../pricing.js';

export const CHAT_TOOL_DECLARATIONS = [
  {
    name: 'search_cars',
    description: 'Tìm kiếm xe tự lái theo tên, hãng xe, số chỗ, loại nhiên liệu, khoảng giá (minPrice, maxPrice tính bằng VND) hoặc thời gian thuê.',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Từ khóa tên xe hoặc hãng xe' },
        seats: { type: 'integer', description: 'Số chỗ ngồi (4, 5, 7)' },
        fuel: { type: 'string', description: 'Xăng, Dầu diesel, hoặc Điện' },
        minPrice: { type: 'integer', description: 'Giá thuê tối thiểu mỗi ngày (VND, ví dụ 700000)' },
        maxPrice: { type: 'integer', description: 'Giá thuê tối đa mỗi ngày (VND, ví dụ 800000)' },
      },
    },
  },
  {
    name: 'get_car_detail',
    description: 'Xem thông tin chi tiết của một xe theo slug hoặc id.',
    parameters: {
      type: 'object',
      properties: { slugOrId: { type: 'string' } },
      required: ['slugOrId'],
    },
  },
  {
    name: 'get_quote',
    description: 'Tính báo giá thuê xe theo ngày nhận và ngày trả.',
    parameters: {
      type: 'object',
      properties: {
        slugOrId: { type: 'string' },
        startAt: { type: 'string' },
        endAt: { type: 'string' },
      },
      required: ['slugOrId', 'startAt', 'endAt'],
    },
  },
  {
    name: 'search_policies',
    description: 'Tìm kiếm điều kiện thuê xe, chính sách hủy, tiền cọc, bảo mật hoặc FAQ.',
    parameters: {
      type: 'object',
      properties: { keyword: { type: 'string' } },
    },
  },
  {
    name: 'get_contact_info',
    description: 'Lấy thông tin liên hệ hỗ trợ CARRENT AI.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_my_bookings',
    description: 'Xem danh sách đơn thuê của khách hàng đang đăng nhập.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_my_ekyc_status',
    description: 'Xem trạng thái xác thực eKYC của khách hàng đang đăng nhập.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'request_handoff',
    description: 'Chuyển cuộc trò chuyện sang nhân viên hỗ trợ trực tiếp.',
    parameters: { type: 'object', properties: {} },
  },
];

export async function executeChatTool(name, args = {}, context = {}) {
  switch (name) {
    case 'search_cars': {
      const conditions = [`v.status = 'AVAILABLE'`];
      const params = [];
      if (args.q) {
        params.push(`%${args.q}%`);
        conditions.push(`(v.name ILIKE $${params.length} OR v.brand ILIKE $${params.length})`);
      }
      if (args.seats) {
        params.push(Number(args.seats));
        conditions.push(`v.seats = $${params.length}`);
      }
      if (args.fuel) {
        params.push(args.fuel);
        conditions.push(`v.fuel ILIKE $${params.length}`);
      }
      if (args.minPrice) {
        let minP = Number(args.minPrice);
        if (minP > 0 && minP < 10000) minP *= 1000;
        params.push(minP);
        conditions.push(`v.price_per_day >= $${params.length}`);
      }
      if (args.maxPrice) {
        let maxP = Number(args.maxPrice);
        if (maxP > 0 && maxP < 10000) maxP *= 1000;
        params.push(maxP);
        conditions.push(`v.price_per_day <= $${params.length}`);
      }
      const { rows } = await pool.query(
        `SELECT v.id, v.slug, v.name, v.brand, v.seats, v.transmission, v.fuel, v.price_per_day,
                (SELECT url FROM vehicle_images vi WHERE vi.vehicle_id = v.id ORDER BY vi.is_cover DESC, vi.sort_order ASC LIMIT 1) AS image
         FROM vehicles v
         WHERE ${conditions.join(' AND ')}
         ORDER BY v.price_per_day ASC, v.id ASC
         LIMIT 5`,
        params,
      );
      return { cars: rows };
    }
    case 'get_car_detail': {
      const key = String(args.slugOrId || '');
      const isNum = /^\d+$/.test(key);
      const { rows } = await pool.query(
        `SELECT v.*, (SELECT url FROM vehicle_images vi WHERE vi.vehicle_id = v.id ORDER BY vi.is_cover DESC LIMIT 1) AS image
         FROM vehicles v WHERE ${isNum ? 'v.id = $1' : 'v.slug = $1'}`,
        [isNum ? Number(key) : key],
      );
      return { car: rows[0] || null };
    }
    case 'get_quote': {
      const key = String(args.slugOrId || '');
      const isNum = /^\d+$/.test(key);
      const { rows } = await pool.query(
        `SELECT * FROM vehicles WHERE ${isNum ? 'id = $1' : 'slug = $1'}`,
        [isNum ? Number(key) : key],
      );
      if (!rows[0]) return { error: 'Không tìm thấy xe.' };
      return calculateQuote({ vehicle: rows[0], startAt: args.startAt, endAt: args.endAt });
    }
    case 'search_policies': {
      const kw = String(args.keyword || '').trim();
      const pages = await pool.query(
        kw
          ? `SELECT slug, title, body FROM content_pages WHERE title ILIKE $1 OR body ILIKE $1 LIMIT 4`
          : `SELECT slug, title, body FROM content_pages LIMIT 5`,
        kw ? [`%${kw}%`] : [],
      );
      const faqs = await pool.query(
        kw
          ? `SELECT question, answer FROM faqs WHERE question ILIKE $1 OR answer ILIKE $1 LIMIT 4`
          : `SELECT question, answer FROM faqs ORDER BY sort_order ASC LIMIT 4`,
        kw ? [`%${kw}%`] : [],
      );
      return { policies: pages.rows, faqs: faqs.rows };
    }
    case 'get_contact_info': {
      const { rows } = await pool.query(`SELECT title, body FROM content_pages WHERE slug = 'lien-he'`);
      return { contact: rows[0] || null };
    }
    case 'get_my_bookings': {
      if (!context.userId) return { error: 'Bạn cần đăng nhập để xem đơn thuê của mình.' };
      const { rows } = await pool.query(
        `SELECT o.id, o.code, o.status, o.start_at, o.end_at, o.total_amount, v.name AS vehicle_name
         FROM rental_orders o
         JOIN vehicles v ON v.id = o.vehicle_id
         WHERE o.user_id = $1
         ORDER BY o.created_at DESC
         LIMIT 5`,
        [context.userId],
      );
      return { bookings: rows };
    }
    case 'get_my_ekyc_status': {
      if (!context.userId) return { error: 'Bạn cần đăng nhập để kiểm tra trạng thái eKYC.' };
      const { rows } = await pool.query(
        `SELECT id, code, status, reject_reason, created_at FROM ekyc_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [context.userId],
      );
      return { ekyc: rows[0] || { status: 'NONE' } };
    }
    case 'request_handoff': {
      if (context.sessionId) {
        await pool.query(`UPDATE chat_sessions SET status = 'WAITING_STAFF' WHERE id = $1`, [context.sessionId]);
      }
      return { handedOff: true };
    }
    default:
      return { error: 'Công cụ không hợp lệ.' };
  }
}
