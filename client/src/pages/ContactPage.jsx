import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { getContactContent, submitSupportTicket } from '../lib/contentApi.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ContactPage() {
  const { user } = useAuth();
  const [contact, setContact] = useState({ title: 'Thông tin liên hệ', body: '' });
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getContactContent().then((res) => {
      if (res.contact) setContact(res.contact);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({ ...prev, name: prev.name || user.fullName, email: prev.email || user.email }));
    }
  }, [user]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await submitSupportTicket(form);
      setNotice('Đã gửi yêu cầu hỗ trợ thành công. Nhân viên sẽ phản hồi bạn sớm nhất.');
      setForm((prev) => ({ ...prev, subject: '', message: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 lg:px-8">
        <div className="text-xs text-slate-500">
          <Link to="/" className="hover:text-carent">Trang chủ</Link> / <span className="font-medium text-slate-800">Liên hệ</span>
        </div>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">Liên hệ &amp; Hỗ trợ</h1>
        <p className="mt-1 text-sm text-slate-500">Đội ngũ CARRENT AI luôn sẵn sàng giải đáp thắc mắc và hỗ trợ chuyến đi của bạn.</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">{contact.title}</h2>
            <div className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
              {contact.body || 'Địa chỉ: 208 Núi Thành, Hải Châu, TP. Đà Nẵng\nKhu vực phục vụ: Đà Nẵng & Quảng Nam\nHotline: 1900 1234\nEmail: hotro@carrent.vn'}
            </div>
            <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
              Bạn cũng có thể xem trước các câu hỏi thường gặp tại trang <Link to="/guide" className="font-semibold text-carent hover:underline">Hướng dẫn thuê xe</Link>.
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">Gửi yêu cầu hỗ trợ</h2>
            <form onSubmit={submit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Họ và tên</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Email</span>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Chủ đề *</span>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Ví dụ: Hỗ trợ đặt xe, kiểm tra eKYC..."
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Nội dung *</span>
                <textarea
                  rows="4"
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-carent"
                />
              </label>
              {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
              {notice && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}
              <button disabled={busy} className="rounded-lg bg-carent px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f] disabled:opacity-60">
                {busy ? 'Đang gửi…' : 'Gửi yêu cầu'}
              </button>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
