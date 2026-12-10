import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { getFaqs, getPolicies } from '../lib/contentApi.js';

const GUIDE_STEPS = [
  { num: 1, title: 'Tìm và chọn xe', desc: 'Chọn địa điểm, thời gian thuê và chiếc xe phù hợp. Xem kỹ giá, tiện ích và điều kiện của xe.' },
  { num: 2, title: 'Đăng nhập hoặc đăng ký', desc: 'Sử dụng tài khoản CARRENT AI để đặt xe, lưu thông tin và theo dõi đơn thuê của bạn.' },
  { num: 3, title: 'Hoàn tất eKYC', desc: 'Làm theo hướng dẫn xác thực danh tính và giấy phép lái xe. Kiểm tra kết quả trước khi tiếp tục.' },
  { num: 4, title: 'Xác nhận đơn', desc: 'Kiểm tra thời gian, địa điểm nhận/trả, thông tin người thuê và các điều khoản trước khi xác nhận.' },
  { num: 5, title: 'Thanh toán', desc: 'Xem tổng chi phí, chọn phương thức thanh toán và làm theo hướng dẫn hiển thị trong đơn thuê.' },
  { num: 6, title: 'Nhận xe', desc: 'Mang giấy tờ theo yêu cầu của đơn. Cùng bên giao xe kiểm tra hiện trạng, chụp ảnh và ký biên bản bàn giao.' },
  { num: 7, title: 'Trả xe', desc: 'Trả xe đúng hẹn và địa điểm đã thống nhất. Kiểm tra hiện trạng, đối soát chi phí và tiền cọc theo hợp đồng.' },
];

export default function GuidePage() {
  const [policies, setPolicies] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [openIdx, setOpenIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  useEffect(() => {
    getPolicies().then((res) => setPolicies(res.policies || [])).catch(() => {});
    getFaqs().then((res) => setFaqs(res.faqs || [])).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 lg:px-8">
        <div className="text-xs text-slate-500">
          <Link to="/" className="hover:text-carent">Trang chủ</Link> / <span className="font-medium text-slate-800">Hướng dẫn &amp; Chính sách</span>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-carent">Hướng dẫn thuê xe</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Thuê xe dễ dàng trong vài bước</h1>
          <p className="mt-2 text-sm text-slate-500">Từ chọn xe đến trả xe, CARRENT AI giúp bạn nắm rõ từng bước để chủ động cho chuyến đi.</p>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Quy trình thuê xe</h2>
            <span className="text-xs text-slate-400">7 bước cho hành trình của bạn</span>
          </div>
          <div className="mt-5 space-y-5">
            {GUIDE_STEPS.map((step) => (
              <div key={step.num} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-carent">
                  {step.num}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {policies.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-bold text-slate-900">Điều kiện &amp; Chính sách thuê xe</h2>
            <div className="mt-4 space-y-3">
              {policies.map((p, idx) => (
                <div key={p.slug} className="rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{p.title}</span>
                    <span className="text-xs text-slate-400">{openIdx === idx ? 'Thu gọn' : 'Xem'}</span>
                  </button>
                  {openIdx === idx && (
                    <div className="whitespace-pre-line border-t border-slate-100 px-5 py-4 text-xs leading-6 text-slate-600">
                      {p.body}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-bold text-slate-900">Câu hỏi thường gặp</h2>
            <div className="mt-4 space-y-3">
              {faqs.map((f, idx) => (
                <div key={f.id} className="rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(openFaqIdx === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{f.question}</span>
                    <span className="text-xs text-slate-400">{openFaqIdx === idx ? 'Thu gọn' : 'Xem'}</span>
                  </button>
                  {openFaqIdx === idx && (
                    <div className="border-t border-slate-100 px-5 py-4 text-xs leading-6 text-slate-600">
                      {f.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sẵn sàng cho chuyến đi tiếp theo?</h2>
            <p className="mt-1 text-xs text-slate-500">Chọn chiếc xe phù hợp và bắt đầu đặt thuê cùng CARRENT AI.</p>
          </div>
          <Link to="/cars" className="rounded-lg bg-carent px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f]">
            Tìm xe ngay
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
