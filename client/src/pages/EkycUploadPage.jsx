import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { uploadEkycDocuments } from '../lib/ekycApi.js';

function UploadBox({ title, file, errorText, onSelect }) {
  return (
    <div className="space-y-1.5">
      <label
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
          errorText
            ? 'border-red-300 bg-red-50/40 hover:border-red-400'
            : 'border-slate-200 bg-slate-50 hover:border-carent'
        }`}
      >
        <span className="text-xs font-semibold text-slate-700">{title}</span>
        {file ? (
          <>
            <span className="mt-2 text-xs font-medium text-emerald-700">{file.name}</span>
            <span className="mt-1 text-[11px] text-slate-400">Bấm để đổi ảnh khác</span>
          </>
        ) : (
          <>
            <span className="mt-2 text-xs text-slate-500">Kéo thả ảnh vào đây hoặc chọn ảnh từ thiết bị</span>
            <span className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Chọn ảnh</span>
            <span className="mt-2 text-[11px] text-slate-400">JPG/PNG · Tối đa 5MB</span>
          </>
        )}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onSelect(e.target.files?.[0] || null)} />
      </label>
      {errorText && <p className="text-[11px] font-medium text-red-600">{errorText}</p>}
    </div>
  );
}

export default function EkycUploadPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pendingOrderId = params.get('orderId');
  const pendingOrderCode = params.get('code');
  const [cccdFront, setCccdFront] = useState(null);
  const [cccdBack, setCccdBack] = useState(null);
  const [licenseFront, setLicenseFront] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  async function submit() {
    setError('');
    setFieldErrors({});
    if (!cccdFront || !cccdBack || !licenseFront) {
      setError('Vui lòng chọn đủ 3 ảnh: CCCD mặt trước, CCCD mặt sau và GPLX.');
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('cccdFront', cccdFront);
      formData.append('cccdBack', cccdBack);
      formData.append('license', licenseFront);
      const res = await uploadEkycDocuments(formData);
      navigate(`/ekyc/confirm?id=${res.submission.id}`);
    } catch (err) {
      setError(err.message);
      if (err.data?.fieldErrors) setFieldErrors(err.data.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountLayout
      title="Xác thực danh tính"
      subtitle="Hoàn tất eKYC để có thể đặt xe an toàn."
      headerRight={<span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">Xác thực tài khoản</span>}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs">
          <div className="font-bold text-carent">1. Tải giấy tờ</div>
          <div className="text-slate-400">2. Xác nhận thông tin</div>
          <div className="text-slate-400">3. Chờ duyệt</div>
        </div>

        {pendingOrderId && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              Đơn thuê <strong>{pendingOrderCode || `#${pendingOrderId}`}</strong> đã được giữ chỗ và lưu trong{' '}
              <strong>Đơn thuê của tôi</strong>. Hoàn tất eKYC để tiếp tục thanh toán.
            </span>
            <Link to={`/orders/${pendingOrderId}`} className="font-bold text-carent hover:underline">
              Xem đơn thuê
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-slate-700">
          <span>Thông tin của bạn được bảo mật và chỉ sử dụng cho mục đích xác thực thuê xe.</span>
          <Link to="/guide" className="font-semibold text-carent hover:underline">
            Chính sách bảo mật
          </Link>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Căn cước công dân (CCCD)</h2>
            <p className="mt-1 text-xs text-slate-500">Tải ảnh hai mặt của CCCD còn hiệu lực.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <UploadBox
                title="Mặt trước CCCD"
                file={cccdFront}
                errorText={fieldErrors.cccdFront}
                onSelect={(f) => {
                  setCccdFront(f);
                  setFieldErrors((prev) => ({ ...prev, cccdFront: '' }));
                }}
              />
              <UploadBox
                title="Mặt sau CCCD"
                file={cccdBack}
                errorText={fieldErrors.cccdBack}
                onSelect={(f) => {
                  setCccdBack(f);
                  setFieldErrors((prev) => ({ ...prev, cccdBack: '' }));
                }}
              />
            </div>
            <p className="mt-3 text-[11px] text-slate-400">Ảnh rõ nét, không lóa sáng và đủ bốn góc. Chấp nhận CCCD thật hoặc ảnh mô phỏng/mẫu.</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Giấy phép lái xe</h2>
            <p className="mt-1 text-xs text-slate-500">Giấy phép còn hiệu lực.</p>
            <div className="mt-4">
              <UploadBox
                title="Mặt trước giấy phép lái xe"
                file={licenseFront}
                errorText={fieldErrors.license}
                onSelect={(f) => {
                  setLicenseFront(f);
                  setFieldErrors((prev) => ({ ...prev, license: '' }));
                }}
              />
            </div>
          </section>
        </div>

        <p className="text-xs text-slate-500">
          Hệ thống AI sẽ kiểm tra 3 ảnh đúng loại giấy tờ (CCCD mặt trước, CCCD mặt sau, GPLX) và tự động trích xuất thông tin.
        </p>

        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/profile" className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-carent">
            Quay lại
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={submit}
            className="rounded-lg bg-carent px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0d244f] disabled:opacity-60"
          >
            {busy ? 'Đang nhận diện giấy tờ bằng AI…' : 'Tiếp tục xác thực'}
          </button>
        </div>
      </div>
    </AccountLayout>
  );
}
