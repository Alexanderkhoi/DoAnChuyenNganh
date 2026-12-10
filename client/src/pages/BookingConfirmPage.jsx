import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { getCarDetail } from '../lib/carApi.js';
import { getBookingQuote, createBooking } from '../lib/bookingApi.js';
import { getMyEkyc } from '../lib/ekycApi.js';
import { getActivePromotions, validatePromotion } from '../lib/extraApi.js';
import { formatVnd, resolveAssetUrl } from '../lib/api.js';
import { getEkycStatusBadge } from '../lib/statusBadges.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function BookingConfirmPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const carKey = params.get('car') || 'mazda-cx5';

  const [car, setCar] = useState(null);
  const [startAt, setStartAt] = useState(params.get('from') || '');
  const [endAt, setEndAt] = useState(params.get('to') || '');
  const [pickupType, setPickupType] = useState(params.get('pickupType') || 'BRANCH');
  const [pickupAddress, setPickupAddress] = useState(params.get('pickupLocation') || '');
  const [agreed, setAgreed] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [promotions, setPromotions] = useState([]);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [depositMethod, setDepositMethod] = useState('CASH_TRANSFER');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [quote, setQuote] = useState(null);
  const [ekycStatus, setEkycStatus] = useState('NONE');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCarDetail(carKey).then((res) => {
      setCar(res.car);
      setPickupAddress((prev) => prev || res.car?.location || 'Hải Châu, Đà Nẵng');
    }).catch(() => {});
    getMyEkyc().then((res) => setEkycStatus(res.submission?.status || 'NONE')).catch(() => {});
    getActivePromotions().then((res) => setPromotions(res.promotions || [])).catch(() => {});
  }, [carKey]);

  useEffect(() => {
    if (user) {
      setReceiverName((prev) => prev || user.fullName || '');
      setReceiverPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (!car || !startAt || !endAt) {
      setQuote(null);
      return;
    }
    getBookingQuote({ vehicleId: car.id, startAt, endAt, pickupType, promoCode: appliedPromo })
      .then((res) => {
        setQuote(res.quote);
        setError('');
      })
      .catch((err) => {
        setQuote(null);
        setError(err.message);
      });
  }, [car, startAt, endAt, pickupType, appliedPromo]);

  async function selectVoucher(code) {
    setPromoMsg('');
    if (!code) {
      setAppliedPromo('');
      setVoucherOpen(false);
      return;
    }
    try {
      const subtotal = quote ? quote.rentalAmount + quote.deliveryFee : 0;
      const res = await validatePromotion(code, subtotal);
      setAppliedPromo(res.promo.promo_code);
      setPromoMsg(`Đã áp dụng mã ${res.promo.promo_code} (-${formatVnd(res.discount)})`);
      setVoucherOpen(false);
    } catch (err) {
      setPromoMsg(err.message);
    }
  }

  async function submitBooking() {
    setError('');
    if (!startAt || !endAt) return setError('Vui lòng chọn thời gian nhận và trả xe.');
    if (!receiverName.trim()) return setError('Vui lòng nhập họ tên người nhận xe.');
    if (!/^(0|\+84)\d{8,10}$/.test(receiverPhone.trim().replace(/\s+/g, ''))) {
      return setError('Vui lòng nhập số điện thoại người nhận xe hợp lệ.');
    }
    if (!agreed) return setError('Vui lòng đồng ý với điều khoản thuê xe.');
    setBusy(true);
    try {
      const res = await createBooking({
        vehicleId: car.id,
        startAt,
        endAt,
        pickupType,
        pickupAddress,
        receiverName: receiverName.trim(),
        receiverPhone: receiverPhone.trim(),
        depositMethod,
        promoCode: appliedPromo,
      });
      if (res.requiresEkyc) {
        navigate(`/ekyc?orderId=${res.order.id}&code=${encodeURIComponent(res.order.code)}`);
      } else {
        navigate(`/payment?orderId=${res.order.id}`);
      }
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Xác nhận đặt xe</h1>
            <p className="mt-1 text-xs text-slate-500">Kiểm tra thông tin chuyến đi và chi phí trước khi xác nhận.</p>
          </div>
          {(() => {
            const badge = getEkycStatusBadge(ekycStatus);
            return (
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}>
                {badge.label}
              </span>
            );
          })()}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            {car && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Xe bạn đã chọn</h2>
                  <Link to="/cars" className="text-xs font-semibold text-carent hover:underline">
                    Thay đổi
                  </Link>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  {car.images?.[0] && <img src={resolveAssetUrl(car.images[0])} alt={car.name} className="h-24 w-36 rounded-xl object-cover" />}
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{car.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{car.license_plate} · Năm {car.year}</p>
                    <p className="mt-2 text-xs text-slate-600">{car.seats} chỗ · {car.transmission} · {car.fuel}</p>
                  </div>
                </div>
              </section>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Thông tin nhận / trả xe</h2>
                <span className="text-[11px] text-slate-500">Múi giờ Việt Nam (GMT+7)</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Ngày giờ nhận xe *</span>
                  <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Ngày giờ trả xe *</span>
                  <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" />
                </label>
              </div>
              {quote && (
                <p className="mt-3 text-xs font-semibold text-carent">
                  Thời gian thuê: {quote.days} ngày
                </p>
              )}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Hình thức nhận xe</span>
                  <select value={pickupType} onChange={(e) => setPickupType(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none">
                    <option value="BRANCH">Nhận tại chi nhánh</option>
                    <option value="DELIVERY">Giao xe tận nơi</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-500">Địa điểm nhận/trả</span>
                  <input type="text" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none" />
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Chính sách đặt cọc &amp; Hoàn cọc</h2>
                  <p className="mt-1 text-xs text-slate-500">Tiền cọc thế chấp an toàn - Hoàn trả 100% khi nhận lại xe</p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {car ? formatVnd(car.deposit_amount) : '—'}
                </span>
              </div>

              <p className="mt-4 text-xs font-semibold text-slate-700">Chọn hình thức đặt cọc bạn muốn:</p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    depositMethod === 'CASH_TRANSFER'
                      ? 'border-carent bg-blue-50/40 ring-1 ring-carent/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="depositMethod"
                      checked={depositMethod === 'CASH_TRANSFER'}
                      onChange={() => setDepositMethod('CASH_TRANSFER')}
                      className="mt-0.5 accent-carent"
                    />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-900">Cọc tiền mặt / Chuyển khoản</p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                        Thanh toán cọc {car ? formatVnd(car.deposit_amount) : 'theo quy định'} để xác nhận giữ xe. Hoàn trả 100% khi trả xe.
                      </p>
                      <span className="mt-2.5 inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-carent">
                        Phổ biến nhất
                      </span>
                    </div>
                  </div>
                </label>

                <label
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    depositMethod === 'MOTORBIKE_COLLATERAL'
                      ? 'border-carent bg-blue-50/40 ring-1 ring-carent/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="depositMethod"
                      checked={depositMethod === 'MOTORBIKE_COLLATERAL'}
                      onChange={() => setDepositMethod('MOTORBIKE_COLLATERAL')}
                      className="mt-0.5 accent-carent"
                    />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-900">Thế chấp xe máy + Cavet gốc</p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                        Để lại xe máy và giấy tờ xe chính chủ tại bãi xe khi nhận bàn giao ô tô.
                      </p>
                      <span className="mt-2.5 inline-block rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                        Thỏa thuận khi nhận xe
                      </span>
                    </div>
                  </div>
                </label>
              </div>

              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
                <p className="font-bold">Cam kết hoàn cọc minh bạch khi trả xe:</p>
                <p className="mt-1 leading-relaxed text-emerald-800">
                  Khi hoàn thành chuyến đi và bàn giao lại xe, nhân viên kỹ thuật sẽ đối soát hiện trạng xe và hoàn trả toàn bộ phần cọc còn lại{' '}
                  <strong>{car ? formatVnd(car.deposit_amount) : '—'}</strong> (sau khi trừ phụ phí nếu có).
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Thông tin người nhận xe</h2>
                <span className="text-xs text-slate-400">Người đặt xe trực tiếp nhận bàn giao</span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Họ và tên người nhận xe <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="Nhập họ và tên người nhận xe"
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-carent"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Số điện thoại nhận xe <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="tel"
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value)}
                    placeholder="Nhập số điện thoại liên hệ"
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-carent"
                  />
                </label>
              </div>

              <label className="mt-4 block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Địa chỉ giao xe tận nơi</span>
                <input
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="Sân bay Quốc tế Đà Nẵng / Khách sạn trung tâm"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-carent"
                />
              </label>
            </section>

            {ekycStatus !== 'APPROVED' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                Bạn chưa được duyệt eKYC. Khi bấm <strong>Xác nhận đặt xe</strong>, đơn thuê sẽ được lưu vào mục{' '}
                <Link to="/orders" className="font-bold underline">Đơn thuê của tôi</Link> và hệ thống sẽ chuyển bạn tới{' '}
                <Link to="/ekyc" className="font-bold underline">Xác thực eKYC</Link> trước khi thanh toán.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
              <span>Cần hỗ trợ đặt xe? Hotline <strong className="text-slate-900">1900 6868</strong></span>
              <Link to="/contact" className="font-semibold text-carent hover:underline">Liên hệ CARRENT AI</Link>
            </div>

            <Link to={`/cars/${carKey}`} className="inline-block text-xs font-semibold text-slate-600 hover:text-carent">
              Quay lại chi tiết xe
            </Link>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Tóm tắt thanh toán</h2>
            <p className="mt-1 text-xs text-slate-400">Đơn vị: Việt Nam đồng (VND)</p>

            <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-xs text-slate-600">
              <div className="flex justify-between"><span>Giá thuê theo ngày</span><span className="font-semibold text-slate-800">{car ? formatVnd(car.price_per_day) : '—'}</span></div>
              <div className="flex justify-between"><span>Số ngày thuê</span><span className="font-semibold text-slate-800">{quote ? `${quote.days} ngày` : '—'}</span></div>
              <div className="flex justify-between"><span>Tiền thuê xe</span><span className="font-semibold text-slate-800">{quote ? formatVnd(quote.rentalAmount) : '—'}</span></div>
              <div className="flex justify-between"><span>Phí giao nhận</span><span className="font-semibold text-slate-800">{quote ? formatVnd(quote.deliveryFee) : '—'}</span></div>
              {quote?.discount > 0 && (
                <div className="flex justify-between text-emerald-700"><span>Giảm giá ({appliedPromo})</span><span className="font-semibold">-{formatVnd(quote.discount)}</span></div>
              )}
            </div>

            <div className="border-b border-slate-100 py-3">
              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ff6600] text-white">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
                        <path strokeLinecap="round" d="M9 12h6" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff6600]">CARRENT VOUCHER</p>
                      <p className="text-xs font-bold text-slate-900">Mã giảm giá ưu đãi</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVoucherOpen(true)}
                    className="shrink-0 rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-[#ff6600] transition hover:bg-orange-50"
                  >
                    {appliedPromo ? 'Đổi mã >' : 'Chọn mã >'}
                  </button>
                </div>

                {appliedPromo ? (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-dashed border-emerald-300 bg-white px-3 py-2 text-xs">
                    <span className="font-semibold text-emerald-700">
                      Đang dùng: <strong>{appliedPromo}</strong>
                      {quote?.discount > 0 ? ` (-${formatVnd(quote.discount)})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => selectVoucher('')}
                      className="text-[11px] font-semibold text-slate-500 hover:text-red-600"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setVoucherOpen(true)}
                    className="mt-2.5 w-full rounded-lg border border-dashed border-orange-300 bg-white px-3 py-2.5 text-center text-xs font-bold text-[#cc4b00] transition hover:bg-orange-50/50"
                  >
                    {promotions.length > 0
                      ? `Có ${promotions.length} mã khuyến mãi đang hoạt động. Bấm để chọn!`
                      : 'Hiện chưa có mã khuyến mãi nào khả dụng.'}
                  </button>
                )}

                {promoMsg && <p className="mt-1.5 text-[11px] font-medium text-slate-600">{promoMsg}</p>}
              </div>
            </div>

            <div className="border-b border-slate-100 py-4 text-xs">
              <div className="flex justify-between text-slate-700">
                <span className="font-semibold">Tiền cọc (hoàn lại)</span>
                <span className="font-semibold">{car ? formatVnd(car.deposit_amount) : '—'}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Thu riêng khi nhận xe, không tính vào tổng tiền.</p>
            </div>

            <div className="flex items-baseline justify-between py-4">
              <span className="text-sm font-bold text-slate-900">Tổng tiền</span>
              <span className="text-xl font-extrabold text-carent">{quote ? formatVnd(quote.totalAmount) : '—'}</span>
            </div>

            <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-carent" />
              <span>Tôi đã đọc và đồng ý <Link to="/guide" className="font-semibold text-carent hover:underline">Điều khoản thuê xe</Link></span>
            </label>

            {error && <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}

            <button
              type="button"
              disabled={busy}
              onClick={submitBooking}
              className="mt-5 block w-full rounded-lg bg-carent py-3 text-center text-sm font-semibold text-white hover:bg-[#0d244f] disabled:opacity-60"
            >
              {busy ? 'Đang tạo đơn…' : 'Xác nhận đặt xe'}
            </button>
          </aside>
        </div>
      </main>

      {voucherOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Chọn mã giảm giá (Voucher)</h3>
                <p className="text-[11px] text-slate-500">Chọn ưu đãi phù hợp cho chuyến đi của bạn</p>
              </div>
              <button
                type="button"
                onClick={() => setVoucherOpen(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-carent"
              >
                Đóng
              </button>
            </div>
            <div className="max-h-80 space-y-3 overflow-y-auto p-5">
              {promotions.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">Hiện chưa có mã khuyến mãi đang hoạt động.</p>
              ) : (
                promotions.map((p) => {
                  const subtotal = quote ? quote.rentalAmount + quote.deliveryFee : 0;
                  const minVal = Number(p.min_booking_value || 0);
                  const eligible = subtotal >= minVal;
                  const isSelected = appliedPromo === p.promo_code;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border p-3.5 transition ${
                        isSelected ? 'border-emerald-300 bg-emerald-50/50' : 'border-orange-200 bg-orange-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="inline-block rounded bg-[#ff6600] px-2 py-0.5 text-[11px] font-extrabold text-white">
                            {p.promo_code}
                          </span>
                          <p className="mt-1.5 text-xs font-bold text-slate-900">
                            Giảm {p.discount_percent}%
                            {Number(p.max_discount_amount) > 0 ? ` (tối đa ${formatVnd(p.max_discount_amount)})` : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {minVal > 0 ? `Đơn tối thiểu ${formatVnd(minVal)}` : 'Áp dụng cho mọi đơn thuê'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!eligible}
                          onClick={() => selectVoucher(p.promo_code)}
                          className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : eligible
                                ? 'bg-carent text-white hover:bg-[#0d244f]'
                                : 'bg-slate-200 text-slate-400'
                          }`}
                        >
                          {isSelected ? 'Đang chọn' : eligible ? 'Áp dụng' : 'Chưa đủ'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
