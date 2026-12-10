import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getEkycDetail, reviewEkycSubmission } from '../lib/adminApi.js';
import { formatDateTime, resolveAssetUrl } from '../lib/api.js';

const STATUS_BADGES = {
  PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Đã từ chối', cls: 'bg-red-50 text-red-700 border-red-200' },
};

export default function AdminEkycDetailPage({ mode }) {
  const { id } = useParams();
  const [sub, setSub] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');
  const backPath = mode === 'staff' ? '/staff/ekyc' : '/admin/ekyc';

  function load() {
    getEkycDetail(id)
      .then((res) => setSub(res.submission))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function handleReview(decision) {
    setError('');
    if (decision === 'REJECTED' && !rejectReason.trim()) {
      setError('Vui lòng nhập lý do từ chối hồ sơ.');
      return;
    }
    try {
      await reviewEkycSubmission(id, { decision, rejectReason });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const badge = STATUS_BADGES[sub?.status] || { label: sub?.status || '—', cls: 'bg-slate-100 text-slate-700 border-slate-200' };

  return (
    <AdminLayout breadcrumb="Hồ sơ eKYC / Chi tiết hồ sơ" mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Chi tiết hồ sơ eKYC</h1>
          <p className="mt-1 text-xs text-slate-500">
            Mã hồ sơ: {sub?.code || '—'} · Gửi lúc: {formatDateTime(sub?.created_at)}
          </p>
        </div>
        <Link to={backPath} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
          Danh sách hồ sơ
        </Link>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {sub && (
        <>
          <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-base font-bold text-slate-900">{sub.full_name}</p>
              <p className="text-xs text-slate-500">Email tài khoản: {sub.user_email}</p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Giấy tờ khách hàng</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {sub.cccd_front_url && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold text-slate-500">CCCD mặt trước</p>
                      <img src={resolveAssetUrl(sub.cccd_front_url)} alt="CCCD mặt trước" className="h-40 w-full rounded-xl border border-slate-200 object-cover" />
                    </div>
                  )}
                  {sub.cccd_back_url && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold text-slate-500">CCCD mặt sau</p>
                      <img src={resolveAssetUrl(sub.cccd_back_url)} alt="CCCD mặt sau" className="h-40 w-full rounded-xl border border-slate-200 object-cover" />
                    </div>
                  )}
                  {sub.license_url && (
                    <div className="sm:col-span-2">
                      <p className="mb-1.5 text-[11px] font-semibold text-slate-500">Giấy phép lái xe (GPLX)</p>
                      <img src={resolveAssetUrl(sub.license_url)} alt="GPLX" className="h-44 w-full rounded-xl border border-slate-200 object-cover" />
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Đối chiếu bản gốc</h2>
                <p className="mt-1 text-xs text-slate-500">So sánh dữ liệu trích xuất từ ảnh giấy tờ với thông tin tài khoản đăng ký.</p>
                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="text-slate-500">Tên trên hồ sơ / Tài khoản</span>
                    <span className="font-semibold text-slate-800">{sub.full_name || '—'}</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="text-slate-500">Số CCCD đối chiếu</span>
                    <span className="font-semibold text-slate-800">{sub.id_number || 'Chưa có'}</span>
                  </div>
                  <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="text-slate-500">Số GPLX đối chiếu</span>
                    <span className="font-semibold text-slate-800">{sub.license_number || 'Chưa có'}</span>
                  </div>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Thông tin xác thực (OCR)</h2>
                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-400">Họ và tên</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.full_name || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-400">Số CCCD</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.id_number || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-400">Số GPLX</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.license_number || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-400">Hạng bằng</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.license_class || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 sm:col-span-2">
                    <p className="text-slate-400">Địa chỉ thường trú</p>
                    <p className="mt-1 font-semibold text-slate-900">{sub.address || '—'}</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs">
                <h2 className="text-sm font-bold text-slate-900">Lưu ý khi kiểm duyệt</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-slate-600">
                  <li>Kiểm tra ảnh CCCD hai mặt và GPLX rõ nét, không bị lóa sáng hoặc cắt góc.</li>
                  <li>Đảm bảo họ tên, số CCCD và số GPLX khớp với dữ liệu nhận diện OCR.</li>
                  <li>Xác nhận GPLX còn hiệu lực và phù hợp với hạng xe ô tô tự lái.</li>
                </ul>
              </section>

              {sub.status === 'PENDING' && (
                <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-sm font-bold text-slate-900">Xử lý hồ sơ</h2>
                  <textarea
                    rows="2"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Nhập lý do từ chối (bắt buộc nếu từ chối)..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-carent"
                  />
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => handleReview('REJECTED')}
                      className="rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview('APPROVED')}
                      className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d244f]"
                    >
                      Duyệt hồ sơ
                    </button>
                  </div>
                </section>
              )}

              {sub.status === 'APPROVED' && (
                <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-800">
                  <p className="font-bold">Hồ sơ đã được phê duyệt</p>
                  <p className="mt-1">Khách hàng đã đủ điều kiện xác thực eKYC để đặt và nhận xe trên hệ thống.</p>
                </section>
              )}

              {sub.status === 'REJECTED' && (
                <section className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs text-red-700">
                  <p className="font-bold">Hồ sơ đã bị từ chối</p>
                  <p className="mt-1">Lý do: {sub.reject_reason || 'Không có lý do chi tiết'}</p>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
