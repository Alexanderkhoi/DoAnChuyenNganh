import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { confirmEkycSubmission, getMyEkyc } from '../lib/ekycApi.js';
import { resolveAssetUrl } from '../lib/api.js';

export default function EkycConfirmPage() {
  const navigate = useNavigate();
  const [submission, setSubmission] = useState(null);
  const [form, setForm] = useState({ fullName: '', idNumber: '', dateOfBirth: '', address: '', licenseNumber: '', licenseClass: 'B2' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyEkyc()
      .then((res) => {
        if (!res.submission) return;
        const s = res.submission;
        setSubmission(s);
        setForm({
          fullName: s.full_name || '',
          idNumber: s.id_number || '',
          dateOfBirth: s.date_of_birth ? String(s.date_of_birth).slice(0, 10) : '',
          address: s.address || '',
          licenseNumber: s.license_number || '',
          licenseClass: s.license_class || 'B2',
        });
      })
      .catch(() => {});
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!submission) return;
    setError('');
    setBusy(true);
    try {
      await confirmEkycSubmission(submission.id, form);
      navigate('/profile');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout title="Kiểm tra thông tin xác thực" subtitle="Đối chiếu thông tin đã nhận diện với giấy tờ trước khi gửi hồ sơ.">
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs">
          <div className="text-emerald-700">1. Tải giấy tờ (Hoàn tất)</div>
          <div className="font-bold text-carent">2. Xác nhận thông tin</div>
          <div className="text-slate-400">3. Chờ duyệt</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
          <span>Thông tin của bạn được bảo mật và mã hóa an toàn trong hệ thống.</span>
          <Link to="/guide" className="font-semibold text-carent hover:underline">
            Chính sách bảo mật
          </Link>
        </div>

        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Giấy tờ đã tải lên</h2>
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    {submission?.cccd_front_url ? (
                      <img src={resolveAssetUrl(submission.cccd_front_url)} alt="CCCD mặt trước" className="h-28 w-full object-cover" />
                    ) : (
                      <div className="grid h-28 place-items-center text-xs text-slate-400">CCCD mặt trước</div>
                    )}
                  </div>
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    {submission?.cccd_back_url ? (
                      <img src={resolveAssetUrl(submission.cccd_back_url)} alt="CCCD mặt sau" className="h-28 w-full object-cover" />
                    ) : (
                      <div className="grid h-28 place-items-center text-xs text-slate-400">CCCD mặt sau</div>
                    )}
                  </div>
                </div>
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {submission?.license_url ? (
                    <img src={resolveAssetUrl(submission.license_url)} alt="GPLX mặt trước" className="h-32 w-full object-cover" />
                  ) : (
                    <div className="grid h-32 place-items-center text-xs text-slate-400">GPLX mặt trước</div>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Thông tin nhận diện</h2>
                <span className="rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">OCR</span>
              </div>
              <div className="mt-4 space-y-4">
                <label className="block"><span className="mb-1 block text-xs text-slate-500">Họ và tên *</span><input required type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className="mb-1 block text-xs text-slate-500">Số CCCD *</span><input required type="text" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" /></label>
                  <label className="block"><span className="mb-1 block text-xs text-slate-500">Ngày sinh</span><input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" /></label>
                </div>
                <label className="block"><span className="mb-1 block text-xs text-slate-500">Địa chỉ *</span><input required type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className="mb-1 block text-xs text-slate-500">Số GPLX *</span><input required type="text" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" /></label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-500">Hạng bằng lái *</span>
                    <select value={form.licenseClass} onChange={(e) => setForm({ ...form, licenseClass: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-carent">
                      <option value="B1">B1</option>
                      <option value="B2">B2</option>
                      <option value="C">C</option>
                    </select>
                  </label>
                </div>
              </div>
              {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
            </section>
          </div>

          <p className="text-xs text-slate-600">
            Thông tin đã chính xác? Vui lòng kiểm tra kỹ họ tên, số CCCD và hạng giấy phép lái xe trước khi gửi hồ sơ.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/ekyc" className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-carent">
              Quay lại
            </Link>
            <button type="submit" disabled={busy || !submission} className="rounded-lg bg-carent px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0d244f] disabled:opacity-60">
              {busy ? 'Đang gửi…' : 'Gửi hồ sơ xác thực'}
            </button>
          </div>
        </form>
      </div>
    </AccountLayout>
  );
}
