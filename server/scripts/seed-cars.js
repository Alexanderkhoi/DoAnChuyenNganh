import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientCarsDir = path.resolve(__dirname, '../../client/src/cars');
const serverUploadsCarsDir = path.resolve(__dirname, '../uploads/cars');

const CAR_TYPES = [
  { name: 'Sedan', seats: 5, description: 'Xe sedan 4-5 chỗ linh hoạt di chuyển trong phố.' },
  { name: 'SUV', seats: 5, description: 'Xe gầm cao rộng rãi, phù hợp nhiều địa hình.' },
  { name: 'MPV', seats: 7, description: 'Xe 7 chỗ gia đình tiện nghi cho chuyến đi xa.' },
  { name: 'Xe điện', seats: 5, description: 'Xe điện vận hành êm ái, thân thiện môi trường.' },
];

const CARS_SEED = [
  { slug: 'mazda-cx5', name: 'Mazda CX-5', brand: 'Mazda', model: 'CX-5', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'mazda_cx5.jpg', price: 950000, deposit: 5000000 },
  { slug: 'toyota-veloz', name: 'Toyota Veloz Cross', brand: 'Toyota', model: 'Veloz Cross', typeName: 'MPV', seats: 7, transmission: 'Số tự động', fuel: 'Xăng', year: 2025, file: 'toyota_veloz.jpg', price: 850000, deposit: 5000000 },
  { slug: 'vinfast-vf8', name: 'VinFast VF 8', brand: 'VinFast', model: 'VF 8', typeName: 'Xe điện', seats: 5, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf8.jpg', price: 1100000, deposit: 5000000 },
  { slug: 'kia-seltos', name: 'Kia Seltos', brand: 'Kia', model: 'Seltos', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2025, file: 'kia_seltos.jpg', price: 850000, deposit: 5000000 },
  { slug: 'hyundai-accent', name: 'Hyundai Accent', brand: 'Hyundai', model: 'Accent', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'hyundai_accent.jpg', price: 650000, deposit: 3000000 },
  { slug: 'kia-carnival', name: 'Kia Carnival', brand: 'Kia', model: 'Carnival', typeName: 'MPV', seats: 7, transmission: 'Số tự động', fuel: 'Dầu diesel', year: 2024, file: 'kia_carnival.jpg', price: 1450000, deposit: 5000000 },
  { slug: 'toyota-yaris-cross', name: 'Toyota Yaris Cross', brand: 'Toyota', model: 'Yaris Cross', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2025, file: 'toyota_yaris_cross.jpg', price: 850000, deposit: 4000000 },
  { slug: 'hyundai-tucson', name: 'Hyundai Tucson', brand: 'Hyundai', model: 'Tucson', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'hyundai_tucson.jpg', price: 950000, deposit: 5000000 },
  { slug: 'mazda-3', name: 'Mazda 3', brand: 'Mazda', model: '3', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2025, file: 'mazda_3.jpg', price: 750000, deposit: 3000000 },
  { slug: 'mazda-6', name: 'Mazda 6', brand: 'Mazda', model: '6', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'mazda_6.jpg', price: 900000, deposit: 4000000 },
  { slug: 'mazda-2', name: 'Mazda 2', brand: 'Mazda', model: '2', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'mazda_2.jpg', price: 650000, deposit: 3000000 },
  { slug: 'mazda-cx30', name: 'Mazda CX-30', brand: 'Mazda', model: 'CX-30', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'mazda_cx30.jpg', price: 880000, deposit: 4000000 },
  { slug: 'mazda-cx8', name: 'Mazda CX-8', brand: 'Mazda', model: 'CX-8', typeName: 'SUV', seats: 7, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'mazda_cx8.jpg', price: 1200000, deposit: 5000000 },
  { slug: 'kia-cerato', name: 'Kia Cerato', brand: 'Kia', model: 'Cerato', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2023, file: 'mazda_cerato.jpg', price: 680000, deposit: 3000000 },
  { slug: 'kia-k3', name: 'Kia K3', brand: 'Kia', model: 'K3', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'kia_k3.jpg', price: 720000, deposit: 3000000 },
  { slug: 'kia-sorento', name: 'Kia Sorento', brand: 'Kia', model: 'Sorento', typeName: 'SUV', seats: 7, transmission: 'Số tự động', fuel: 'Dầu diesel', year: 2024, file: 'kia_sorento.jpg', price: 1150000, deposit: 5000000 },
  { slug: 'kia-sportage', name: 'Kia Sportage', brand: 'Kia', model: 'Sportage', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'kia_sportage.jpg', price: 950000, deposit: 5000000 },
  { slug: 'hyundai-custin', name: 'Hyundai Custin', brand: 'Hyundai', model: 'Custin', typeName: 'MPV', seats: 7, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'hyundai_custin.jpg', price: 1150000, deposit: 5000000 },
  { slug: 'hyundai-elantra', name: 'Hyundai Elantra', brand: 'Hyundai', model: 'Elantra', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'hyundai_elantra.jpg', price: 740000, deposit: 3000000 },
  { slug: 'hyundai-stargazer', name: 'Hyundai Stargazer', brand: 'Hyundai', model: 'Stargazer', typeName: 'MPV', seats: 7, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'hyundai_stargazer.jpg', price: 820000, deposit: 4000000 },
  { slug: 'toyota-camry', name: 'Toyota Camry', brand: 'Toyota', model: 'Camry', typeName: 'Sedan', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'toyota_camry.jpg', price: 1250000, deposit: 5000000 },
  { slug: 'toyota-fortuner', name: 'Toyota Fortuner', brand: 'Toyota', model: 'Fortuner', typeName: 'SUV', seats: 7, transmission: 'Số tự động', fuel: 'Dầu diesel', year: 2024, file: 'toyota_fortuner.jpg', price: 1150000, deposit: 5000000 },
  { slug: 'toyota-raize', name: 'Toyota Raize', brand: 'Toyota', model: 'Raize', typeName: 'SUV', seats: 5, transmission: 'Số tự động', fuel: 'Xăng', year: 2024, file: 'toyota_RAIZE.png', price: 650000, deposit: 3000000 },
  { slug: 'vinfast-vf3', name: 'VinFast VF 3', brand: 'VinFast', model: 'VF 3', typeName: 'Xe điện', seats: 4, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf3.jpg', price: 500000, deposit: 2000000 },
  { slug: 'vinfast-vf4', name: 'VinFast VF 4', brand: 'VinFast', model: 'VF 4', typeName: 'Xe điện', seats: 5, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf4.jpg', price: 650000, deposit: 3000000 },
  { slug: 'vinfast-vf5', name: 'VinFast VF 5', brand: 'VinFast', model: 'VF 5', typeName: 'Xe điện', seats: 5, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf5.png', price: 700000, deposit: 3000000 },
  { slug: 'vinfast-vf6', name: 'VinFast VF 6', brand: 'VinFast', model: 'VF 6', typeName: 'Xe điện', seats: 5, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf6.jpg', price: 850000, deposit: 4000000 },
  { slug: 'vinfast-vf7', name: 'VinFast VF 7', brand: 'VinFast', model: 'VF 7', typeName: 'Xe điện', seats: 5, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf7.jpg', price: 980000, deposit: 5000000 },
  { slug: 'vinfast-vf9', name: 'VinFast VF 9', brand: 'VinFast', model: 'VF 9', typeName: 'Xe điện', seats: 7, transmission: 'Số tự động', fuel: 'Điện', year: 2025, file: 'vf9.jpg', price: 1550000, deposit: 5000000 },
];

const DN_QN_LOCATIONS = [
  'Hải Châu, Đà Nẵng',
  'Sơn Trà, Đà Nẵng',
  'Ngũ Hành Sơn, Đà Nẵng',
  'Cẩm Lệ, Đà Nẵng',
  'Sân bay Quốc tế Đà Nẵng',
  'TP. Hội An, Quảng Nam',
  'TP. Tam Kỳ, Quảng Nam',
];

const CONTENT_PAGES = [
  { slug: 'dieu-kien-thue', title: 'Điều kiện thuê xe', body: 'Chuẩn bị CCCD gắn chip và Giấy phép lái xe ô tô còn hiệu lực, phù hợp hạng xe thuê. Hoàn tất xác thực eKYC trên tài khoản trước khi đặt xe.' },
  { slug: 'chinh-sach-huy', title: 'Chính sách hủy đơn', body: 'Yêu cầu hủy đơn trước thời điểm nhận xe 24 giờ được xem xét hoàn 100% tiền thuê đã thanh toán. Hủy trong vòng 24 giờ trước giờ nhận xe sẽ áp dụng phí hủy theo quy định hợp đồng.' },
  { slug: 'tien-coc', title: 'Chính sách tiền cọc', body: 'Tiền cọc đảm bảo được thu khi bàn giao xe và hoàn trả đầy đủ trong vòng 24 giờ sau khi trả xe nếu không phát sinh chi phí.' },
  { slug: 'bao-mat', title: 'Chính sách bảo mật', body: 'Giấy tờ eKYC và thông tin cá nhân của khách hàng được mã hóa và chỉ phục vụ mục đích xác minh danh tính thuê xe.' },
  { slug: 'lien-he', title: 'Thông tin liên hệ', body: 'Hotline: 1900 1234\nEmail: hotro@carrent.vn\nĐịa chỉ: 208 Núi Thành, Hải Châu, TP. Đà Nẵng\nGiờ hỗ trợ: 07:00 - 22:00 hàng ngày' },
];

const FAQS = [
  { question: 'Thuê xe tự lái cần giấy tờ gì?', answer: 'Bạn cần CCCD gắn chip còn hiệu lực và Giấy phép lái xe ô tô hạng B1/B2 trở lên đã được xác thực eKYC trên hệ thống.', sortOrder: 1 },
  { question: 'Tiền cọc được thu và hoàn lại như thế nào?', answer: 'Tiền cọc được thu riêng khi nhận xe và hoàn trả trong vòng 24 giờ sau khi bạn trả xe và đối soát xong.', sortOrder: 2 },
  { question: 'Tôi có thể gia hạn thời gian thuê không?', answer: 'Có. Bạn có thể gửi yêu cầu gia hạn ngay trên trang Chi tiết đơn thuê nếu xe vẫn còn lịch trống.', sortOrder: 3 },
];

async function run() {
  await fs.mkdir(serverUploadsCarsDir, { recursive: true });

  const typeMap = {};
  for (const t of CAR_TYPES) {
    const { rows } = await pool.query(
      `INSERT INTO vehicle_types (name, seats, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (name) DO UPDATE SET seats = EXCLUDED.seats, description = EXCLUDED.description
       RETURNING id`,
      [t.name, t.seats, t.description],
    );
    typeMap[t.name] = rows[0].id;
  }

  for (let i = 0; i < CARS_SEED.length; i += 1) {
    const car = CARS_SEED[i];
    const plate = `43A-${String(10000 + i * 137).slice(0, 5)}`;
    const location = DN_QN_LOCATIONS[i % DN_QN_LOCATIONS.length];
    const srcImg = path.join(clientCarsDir, car.file);
    const destImg = path.join(serverUploadsCarsDir, car.file);
    try {
      await fs.copyFile(srcImg, destImg);
    } catch {
      /* Skip if image missing */
    }
    const imageUrl = `/uploads/cars/${car.file}`;

    const { rows } = await pool.query(
      `INSERT INTO vehicles (vehicle_type_id, brand, model, name, slug, license_plate, year, seats, transmission, fuel, location, price_per_day, deposit_amount, delivery_fee, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 100000, $14)
       ON CONFLICT (slug) DO UPDATE SET
         vehicle_type_id = EXCLUDED.vehicle_type_id,
         name = EXCLUDED.name,
         seats = EXCLUDED.seats,
         fuel = EXCLUDED.fuel,
         location = EXCLUDED.location
       RETURNING id`,
      [
        typeMap[car.typeName],
        car.brand,
        car.model,
        car.name,
        car.slug,
        plate,
        car.year,
        car.seats,
        car.transmission,
        car.fuel,
        location,
        car.price,
        car.deposit,
        `Xe ${car.name} đời ${car.year}, ${car.seats} chỗ, ${car.transmission}, nhiên liệu ${car.fuel} tại ${location}. Bảo dưỡng định kỳ và kiểm tra an toàn trước mỗi chuyến đi.`,
      ],
    );

    const carId = rows[0].id;
    const existingImg = await pool.query('SELECT 1 FROM vehicle_images WHERE vehicle_id = $1 LIMIT 1', [carId]);
    if (!existingImg.rowCount) {
      await pool.query(
        'INSERT INTO vehicle_images (vehicle_id, url, sort_order, is_cover) VALUES ($1, $2, 0, TRUE)',
        [carId, imageUrl],
      );
    }
  }

  for (const page of CONTENT_PAGES) {
    await pool.query(
      `INSERT INTO content_pages (slug, title, body)
       VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO NOTHING`,
      [page.slug, page.title, page.body],
    );
  }

  const faqCount = await pool.query('SELECT COUNT(*)::int AS c FROM faqs');
  if (faqCount.rows[0].c === 0) {
    for (const f of FAQS) {
      await pool.query(
        'INSERT INTO faqs (question, answer, sort_order) VALUES ($1, $2, $3)',
        [f.question, f.answer, f.sortOrder],
      );
    }
  }

  const DEMO_USERS = [
    { fullName: 'Quản trị viên CARRENT AI', email: 'admin@carrentai.vn', phone: '0905000001', password: 'Admin@123', role: 'ROLE_ADMIN', ekycStatus: 'APPROVED' },
    { fullName: 'Nhân viên hỗ trợ CARRENT AI', email: 'staff@carrentai.vn', phone: '0905000002', password: 'Staff@123', role: 'ROLE_STAFF', ekycStatus: 'APPROVED' },
    { fullName: 'Nguyễn Văn Khách', email: 'khachhang@carrentai.vn', phone: '0905000003', password: 'Customer@123', role: 'ROLE_CUSTOMER', ekycStatus: 'NONE' },
  ];

  for (const u of DEMO_USERS) {
    const hash = await bcrypt.hash(u.password, 12);
    const uRes = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [u.fullName, u.email, u.phone, hash, u.role],
    );
    const userId = uRes.rows[0]?.id || (await pool.query('SELECT id FROM users WHERE email = $1', [u.email])).rows[0]?.id;
    if (userId) {
      await pool.query(
        `INSERT INTO customer_profiles (user_id, ekyc_status) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING`,
        [userId, u.ekycStatus],
      );
    }
  }

  console.log(`Seeded ${CARS_SEED.length} cars, content pages, FAQs, and demo users.`);
}

run()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
