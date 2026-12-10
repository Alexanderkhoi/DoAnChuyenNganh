import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';

const POLICY_SECTIONS = [
  {
    id: 'ekyc',
    tabLabel: '1. Điều kiện & eKYC',
    title: '1. Điều kiện thuê xe & Xác thực eKYC',
    badge: 'Bắt buộc',
    badgeStyle: 'bg-blue-50 text-carent border-blue-200',
    subtitle: 'Quy định về độ tuổi, giấy phép lái xe và quy trình xác thực danh tính trực tuyến (eKYC).',
    items: [
      {
        title: 'Độ tuổi và năng lực hành vi',
        body: 'Người thuê xe phải từ đủ 20 tuổi trở lên, có đầy đủ năng lực hành vi dân sự theo quy định của pháp luật Việt Nam.',
      },
      {
        title: 'Giấy phép lái xe (GPLX)',
        body: 'Có giấy phép lái xe ô tô hạng B1 (số tự động), B2 (số sàn và tự động) hoặc hạng C trở lên còn hiệu lực tối thiểu 30 ngày tính đến ngày kết thúc hành trình thuê.',
      },
      {
        title: 'Xác thực danh tính eKYC',
        body: 'Bắt buộc hoàn thành xác thực eKYC bằng Căn cước công dân gắn chip (CCCD) và ảnh chụp GPLX trên nền tảng CARRENT AI trước khi nhận xe. Người đứng tên trên hợp đồng phải là người trực tiếp nhận xe và ký biên bản bàn giao.',
      },
      {
        title: 'Đăng ký người lái phụ',
        body: 'Trường hợp có người lái thay thế hoặc lái phụ, khách hàng cần xuất trình và đăng ký thông tin GPLX của người lái phụ với nhân viên bàn giao xe.',
      },
    ],
  },
  {
    id: 'deposit',
    tabLabel: '2. Cọc & Hoàn tiền',
    title: '2. Chính sách Đặt cọc thế chấp & Hoàn tiền',
    badge: 'Tài chính',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    subtitle: 'Quy định về hạn mức tiền cọc tài sản, thời gian hoàn trả và khấu trừ đối soát phạt nguội.',
    items: [
      {
        title: 'Hạn mức tiền cọc thế chấp',
        body: 'Tiền cọc tài sản giữ xe được quy định theo từng phân khúc xe: Xe phổ thông (Sedan/Hatchback): 3.000.000đ – 5.000.000đ; Xe SUV 7 chỗ & MPV: 5.000.000đ – 8.000.000đ; Xe điện cao cấp (VF 8/VF 9/Lexus): 10.000.000đ.',
      },
      {
        title: 'Hình thức thế chấp',
        body: 'Khách hàng có thể chuyển khoản tiền mặt qua tài khoản công ty CARRENT AI hoặc thế chấp bằng xe máy chính chủ (kèm giấy đăng ký xe/cà-vẹt gốc) có giá trị định giá tương đương hạn mức cọc.',
      },
      {
        title: 'Quy trình và thời hạn hoàn cọc',
        body: 'Ngay khi khách hàng trả xe, hai bên tiến hành nghiệm thu thân vỏ và máy móc. Tiền cọc được hoàn trả ngay lập tức 100% qua chuyển khoản ngân hàng nếu xe không phát sinh hư hỏng, trầy xước mới.',
      },
      {
        title: 'Đối soát phạt nguội giao thông',
        body: 'Hệ thống giữ lại 1.000.000đ – 2.000.000đ tiền cọc đối soát phạt nguội trong thời hạn 15 ngày đối với khu vực Đà Nẵng – Quảng Nam (30 ngày đối với xe di chuyển ngoại tỉnh). Sau thời hạn trên, nếu không có biên bản vi phạm từ Cổng thông tin Cục CSGT, toàn bộ số tiền giữ lại sẽ tự động chuyển khoản hoàn trả 100% đến khách hàng.',
      },
    ],
  },
  {
    id: 'cancel',
    tabLabel: '3. Hủy đơn & Gia hạn',
    title: '3. Quy định Hủy đơn & Gia hạn chuyến đi',
    badge: 'Linh hoạt',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    subtitle: 'Chính sách hoàn tiền khi hủy chuyến và biểu phí khi có nhu cầu gia hạn thời gian thuê xe.',
    items: [
      {
        title: 'Hủy trước 24 giờ nhận xe',
        body: 'Miễn phí hủy hoàn toàn. Khách hàng được hoàn trả 100% số tiền cọc hoặc tiền thanh toán trước trong vòng 24 giờ làm việc.',
      },
      {
        title: 'Hủy từ 12 đến 24 giờ trước nhận xe',
        body: 'Khấu trừ phí giữ xe tương đương 30% giá thuê của 01 ngày. Số tiền còn lại được hoàn lại cho khách hàng.',
      },
      {
        title: 'Hủy dưới 12 giờ hoặc không đến nhận xe (No-show)',
        body: 'Khấu trừ phí tương đương 50% giá thuê của ngày đầu tiên do xe đã được chuẩn bị và điều phối riêng.',
      },
      {
        title: 'Gia hạn thời gian thuê',
        body: 'Khách hàng có thể gửi yêu cầu gia hạn ngay trên trang "Đơn thuê của tôi" hoặc liên hệ tổng đài trước giờ trả xe ít nhất 04 giờ. Hệ thống chấp thuận nếu xe chưa có khách đặt tiếp, giá thuê theo đơn giá niêm yết trong hợp đồng.',
      },
    ],
  },
  {
    id: 'handover',
    tabLabel: '4. Bàn giao & Xăng xe',
    title: '4. Bàn giao xe, Nhiên liệu & Vệ sinh nội thất',
    badge: 'Vận hành',
    badgeStyle: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    subtitle: 'Quy định về quãng đường giới hạn, mức xăng/pin khi nhận – trả và giữ gìn vệ sinh xe.',
    items: [
      {
        title: 'Giới hạn quãng đường di chuyển',
        body: 'Giới hạn tiêu chuẩn 300 km/ngày (cộng dồn theo tổng số ngày thuê). Phụ phí vượt giới hạn 3.000đ – 5.000đ/km tùy phân khúc xe.',
      },
      {
        title: 'Mức nhiên liệu / Pin khi nhận – trả',
        body: 'Xe được bàn giao với mức xăng/pin cụ thể ghi trên biên bản bàn giao. Khách hàng vui lòng hoàn trả xe với mức nhiên liệu tương đương hoặc thanh toán phần chênh lệch theo giá niêm yết.',
      },
      {
        title: 'Vệ sinh và mùi trong khoang xe',
        body: 'Không hút thuốc, không mang thực phẩm nặng mùi hoặc thú cưng lên xe nếu chưa đăng ký. Phí vệ sinh khử mùi chuyên sâu (nếu phát sinh) từ 300.000đ – 500.000đ.',
      },
      {
        title: 'Thời gian bàn giao & trả xe trễ',
        body: 'Miễn phí linh hoạt trễ tối đa 30 phút. Từ 30 phút đến dưới 04 giờ tính 100.000đ – 150.000đ/giờ; quá 04 giờ tính tròn 01 ngày thuê.',
      },
    ],
  },
  {
    id: 'insurance',
    tabLabel: '5. Bảo hiểm & Sự cố',
    title: '5. Bảo hiểm & Xử lý sự cố va quẹt',
    badge: 'An toàn',
    badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    subtitle: 'Chính sách bảo hiểm vật chất, bảo hiểm TNDS và quy trình phối hợp xử lý sự cố.',
    items: [
      {
        title: 'Bảo hiểm bắt buộc & vật chất',
        body: '100% xe tại CARRENT AI đều có bảo hiểm TNDS bắt buộc và bảo hiểm vật chất thân vỏ theo quy định hợp đồng.',
      },
      {
        title: 'Quy trình khi xảy ra va quẹt / tai nạn',
        body: 'Giữ nguyên hiện trường, chụp ảnh/video và gọi ngay Hotline 1900 6868 để đội ngũ kỹ thuật CARRENT AI hướng dẫn phối hợp xử lý và làm việc với đơn vị bảo hiểm.',
      },
      {
        title: 'Trường hợp không được bảo hiểm chi trả',
        body: 'Lái xe trong tình trạng có nồng độ cồn hoặc chất kích thích, không có GPLX hợp lệ, chạy quá tốc độ nghiêm trọng hoặc tự ý rời khỏi hiện trường.',
      },
      {
        title: 'Hỗ trợ cứu hộ 24/7',
        body: 'Miễn phí cứu hộ kỹ thuật khẩn cấp trong phạm vi Đà Nẵng – Quảng Nam đối với các lỗi phát sinh từ hệ thống vận hành của xe.',
      },
    ],
  },
  {
    id: 'privacy',
    tabLabel: '6. Bảo mật thông tin',
    title: '6. Chính sách Bảo mật thông tin cá nhân',
    badge: 'Bảo mật',
    badgeStyle: 'bg-purple-50 text-purple-700 border-purple-200',
    subtitle: 'Cam kết mã hóa và bảo vệ dữ liệu CCCD, GPLX, hồ sơ eKYC của khách hàng.',
    items: [
      {
        title: 'Mã hóa dữ liệu định danh eKYC',
        body: 'Ảnh CCCD, GPLX và thông tin OCR được lưu trữ bảo mật trên hạ tầng đám mây và chỉ sử dụng cho mục đích xác minh hợp đồng thuê xe.',
      },
      {
        title: 'Không chia sẻ cho bên thứ ba',
        body: 'CARRENT AI cam kết không bán, trao đổi hoặc tiết lộ dữ liệu cá nhân của khách hàng cho bất kỳ bên thứ ba nào ngoại trừ yêu cầu hợp pháp từ cơ quan chức năng.',
      },
      {
        title: 'Quyền kiểm soát thông tin',
        body: 'Khách hàng có thể xem, cập nhật thông tin hồ sơ cá nhân hoặc gửi yêu cầu hỗ trợ xóa dữ liệu xác thực khi không còn sử dụng dịch vụ.',
      },
      {
        title: 'Lưu trữ nhật ký giao dịch',
        body: 'Lịch sử đơn thuê và giao dịch thanh toán được lưu trữ minh bạch để phục vụ đối soát hóa đơn, hoàn cọc và bảo vệ quyền lợi khách hàng.',
      },
    ],
  },
];

export default function PoliciesPage() {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [openIds, setOpenIds] = useState(['ekyc', 'deposit', 'cancel']);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POLICY_SECTIONS.filter((sec) => {
      if (activeTab !== 'all' && sec.id !== activeTab) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.subtitle.toLowerCase().includes(q) ||
        sec.items.some((it) => it.title.toLowerCase().includes(q) || it.body.toLowerCase().includes(q))
      );
    });
  }, [query, activeTab]);

  function toggleSection(id) {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function expandAll() {
    setOpenIds(POLICY_SECTIONS.map((s) => s.id));
  }

  function collapseAll() {
    setOpenIds([]);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 lg:px-8">
        <div className="text-xs text-slate-500">
          <Link to="/" className="hover:text-carent">Trang chủ</Link> /{' '}
          <span className="font-medium text-slate-800">Chính sách thuê xe</span>
        </div>

        <section className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f2957] via-[#173978] to-[#23438e] p-7 text-white shadow-sm sm:p-9">
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-100">
            Quy chuẩn dịch vụ CARRENT AI
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Chính sách &amp; Quy định Thuê xe
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-blue-100/90">
            Minh bạch, rõ ràng và an tâm trên từng cây số. Nắm rõ các quy định về điều kiện nhận xe, đặt cọc thế chấp,
            đối soát hoàn cọc và bảo mật dữ liệu định danh eKYC tại Đà Nẵng &amp; Quảng Nam.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-blue-100">
            <span>Miễn phí hủy trước 24h</span>
            <span>•</span>
            <span>Hoàn cọc tức thì</span>
            <span>•</span>
            <span>Bảo hiểm 100% các xe</span>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm chính sách (ví dụ: cọc, hủy xe, phạt nguội, xăng, km...)"
              className="h-10 w-full rounded-xl border border-slate-200 px-4 text-xs text-slate-700 outline-none focus:border-carent sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={expandAll}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-carent hover:text-carent"
              >
                Mở tất cả
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-carent hover:text-carent"
              >
                Thu gọn
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-carent hover:text-carent"
              >
                In / Tải PDF
              </button>
            </div>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === 'all' ? 'bg-carent text-white' : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-carent'
              }`}
            >
              Tất cả chính sách
            </button>
            {POLICY_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveTab(sec.id);
                  if (!openIds.includes(sec.id)) setOpenIds((prev) => [...prev, sec.id]);
                }}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeTab === sec.id
                    ? 'bg-carent text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-carent'
                }`}
              >
                {sec.tabLabel}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 space-y-4">
          {filteredSections.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              Không tìm thấy nội dung chính sách phù hợp với từ khóa "{query}".
            </div>
          ) : (
            filteredSections.map((sec) => {
              const isOpen = openIds.includes(sec.id);
              return (
                <article key={sec.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-4 p-5 text-left transition hover:bg-slate-50/70 sm:p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-bold text-slate-900">{sec.title}</h2>
                        <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${sec.badgeStyle}`}>
                          {sec.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{sec.subtitle}</p>
                    </div>
                    <span className="mt-1 shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      {isOpen ? 'Thu gọn' : 'Xem chi tiết'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-100 p-5 sm:p-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        {sec.items.map((item) => (
                          <div key={item.title} className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4">
                            <h3 className="text-xs font-bold text-slate-900">• {item.title}</h3>
                            <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>

        <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Bạn còn câu hỏi cần giải đáp?</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Đội ngũ chăm sóc khách hàng và hỗ trợ cứu hộ khẩn cấp CARRENT AI luôn túc trực 24/7. Nhấn Zalo 0375 839 301 để được tư vấn nhanh.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <a
              href="https://zalo.me/0375839301"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-[#0099ff] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0084dd]"
            >
              Zalo Chat ngay
            </a>
            <a
              href="tel:19006868"
              className="rounded-lg bg-carent px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0d244f]"
            >
              Hotline 1900 6868
            </a>
            <Link
              to="/cars"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-carent hover:text-carent"
            >
              Xem danh sách xe
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
