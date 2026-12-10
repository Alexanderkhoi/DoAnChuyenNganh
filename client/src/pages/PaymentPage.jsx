import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { QR_IMAGE } from '../data/cars.js';
import { getBookingDetail } from '../lib/bookingApi.js';
import { confirmSandboxPayment, createPayment } from '../lib/paymentApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { getOrderStatusBadge } from '../lib/statusBadges.js';

const METHODS = [
  { id: 'VNPAY', name: 'VNPay', desc: 'Thẻ ATM, thẻ quốc tế hoặc quét mã QR' },
  { id: 'MOMO', name: 'MoMo', desc: 'Thanh toán bằng ví MoMo' },
  { id: 'ZALOPAY', name: 'ZaloPay', desc: 'Thanh toán bằng ví ZaloPay' },
  {
    id: 'BANK',
    name: 'Chuyển khoản ngân hàng (Mã QR VietQR)',
    badge: 'Hiệu lực 2 phút',
    desc: 'Hiển thị mã QR động quét bằng ứng dụng ngân hàng bất kỳ',
  },
];

function formatCountdown(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function PaymentPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const orderId = params.get('orderId');

  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState('VNPAY');
  const [sandboxTx, setSandboxTx] = useState(null);
  const [qrSecondsLeft, setQrSecondsLeft] = useState(120);
  const [copiedField, setCopiedField] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    getBookingDetail(orderId).then((res) => setOrder(res.order)).catch((err) => setError(err.message));
  }, [orderId]);

  useEffect(() => {
    if (method !== 'BANK' || (order && order.status !== 'PENDING_PAYMENT')) return undefined;
    setQrSecondsLeft(120);
    const timer = setInterval(() => {
      setQrSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [method, order?.status]);

  function copyText(key, value) {
    if (!value) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(String(value)).catch(() => {});
    }
    setCopiedField(key);
    setTimeout(() => setCopiedField(''), 1800);
  }

  async function startPayment() {
    if (!order) return;
    setError('');
    setBusy(true);
    try {
      const res = await createPayment(order.id, method);
      if (res.mode === 'vnpay' && res.paymentUrl) {
        window.location.href = res.paymentUrl;
        return;
      }
      setSandboxTx(res.transaction);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function finishSandbox(success) {
    if (!sandboxTx) return;
    setBusy(true);
    try {
      await confirmSandboxPayment(sandboxTx.txn_ref, success);
      navigate(
        success
          ? `/payment/success?txnRef=${encodeURIComponent(sandboxTx.txn_ref)}&orderId=${order.id}&amount=${order.total_amount}`
          : `/payment/failed?txnRef=${encodeURIComponent(sandboxTx.txn_ref)}&orderId=${order.id}&amount=${order.total_amount}`,
      );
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
          <Link to="/orders" className="hover:text-carent">Đơn thuê của tôi</Link> / <span className="font-medium text-slate-800">Thanh toán</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Thanh toán đơn thuê</h1>
            <p className="mt-1 text-xs text-slate-500">Chọn phương thức thanh toán để tiếp tục với đơn thuê của bạn.</p>
          </div>
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Sandbox · Thử nghiệm</span>
        </div>

        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-900">
          Thanh toán an toàn trong môi trường Sandbox — Dữ liệu giao dịch được bảo vệ và không phát sinh giao dịch thật.
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-4">
                  {order?.vehicle_image && <img src={resolveAssetUrl(order.vehicle_image)} alt={order.vehicle_name} className="h-16 w-24 rounded-lg object-cover" />}
                  <div>
                    <p className="text-xs text-slate-400">Mã đơn: {order?.code || '—'}</p>
                    <h2 className="text-base font-bold text-slate-900">{order?.vehicle_name || 'Chưa chọn đơn thuê'}</h2>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-500">{order ? `${order.days} ngày` : '—'}</span>
              </div>
              <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                <div><p className="text-slate-400">Nhận xe</p><p className="mt-1 font-semibold text-slate-800">{formatDateTime(order?.start_at)}</p></div>
                <div><p className="text-slate-400">Trả xe</p><p className="mt-1 font-semibold text-slate-800">{formatDateTime(order?.end_at)}</p></div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Phương thức thanh toán</h2>
              <div className="mt-4 space-y-3">
                {METHODS.map((item) => {
                  const selected = method === item.id;
                  const showVietQr = item.id === 'BANK' && selected && (!order || order.status === 'PENDING_PAYMENT');
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 transition ${
                        selected ? 'border-carent bg-blue-50/40' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selected}
                          onChange={() => {
                            setMethod(item.id);
                            setSandboxTx(null);
                          }}
                          className="mt-1 accent-carent"
                        />
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">{item.name}</p>
                            {item.badge && (
                              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-carent">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                        </div>
                      </label>

                      {showVietQr && (
                        <div className="mt-4 border-t border-blue-100 pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900">
                              Quét mã QR để thanh toán (QR-{String(order?.id || 156913).padStart(6, '0')})
                            </p>
                            {qrSecondsLeft > 0 ? (
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                                Hiệu lực còn: {formatCountdown(qrSecondsLeft)}
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700">
                                  Đã hết hạn (00:00)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQrSecondsLeft(120)}
                                  className="rounded-lg bg-carent px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0d244f]"
                                >
                                  Tạo lại mã QR
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="mt-3 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[170px_1fr] sm:items-center">
                            <div className="flex flex-col items-center justify-center rounded-lg border border-slate-100 bg-slate-50 p-2">
                              <img src={QR_IMAGE} alt="Mã QR VietQR" className="h-36 w-36 object-contain" />
                            </div>
                            <div className="space-y-2.5 text-xs">
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-slate-500">Ngân hàng</span>
                                <span className="font-bold text-slate-900">MB Bank (Quân Đội)</span>
                              </div>
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-slate-500">Số tài khoản</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-900">0905123456</span>
                                  <button
                                    type="button"
                                    onClick={() => copyText('account', '0905123456')}
                                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-carent hover:border-carent"
                                  >
                                    {copiedField === 'account' ? 'Đã chép' : 'Chép'}
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-slate-500">Chủ tài khoản</span>
                                <span className="font-bold text-slate-900">CARRENT AI DANANG</span>
                              </div>
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-slate-500">Số tiền</span>
                                <span className="font-bold text-slate-900">{order ? formatVnd(order.total_amount) : '—'}</span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500">Nội dung CK</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-orange-600">{order?.code || '—'}</span>
                                  <button
                                    type="button"
                                    onClick={() => copyText('content', order?.code || '')}
                                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-carent hover:border-carent"
                                  >
                                    {copiedField === 'content' ? 'Đã chép' : 'Chép'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Tóm tắt thanh toán</h2>
            <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-xs text-slate-600">
              <div className="flex justify-between"><span>Tiền thuê xe</span><span className="font-semibold text-slate-800">{order ? formatVnd(order.rental_amount) : '—'}</span></div>
              <div className="flex justify-between"><span>Phí giao nhận</span><span className="font-semibold text-slate-800">{order ? formatVnd(order.delivery_fee) : '—'}</span></div>
              <div className="flex justify-between"><span>Tiền cọc (thu khi nhận xe)</span><span className="font-semibold text-slate-800">{order ? formatVnd(order.deposit_amount) : '—'}</span></div>
            </div>

            <div className="flex items-baseline justify-between py-4">
              <span className="text-sm font-bold text-slate-900">Tổng thanh toán</span>
              <span className="text-xl font-extrabold text-carent">{order ? formatVnd(order.total_amount) : '—'}</span>
            </div>

            {error && <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}

            {order && order.status !== 'PENDING_PAYMENT' ? (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <p className="font-bold">Đơn thuê hiện ở trạng thái: {getOrderStatusBadge(order.status).label}</p>
                <Link to={`/orders/${order.id}`} className="block w-full rounded-lg bg-carent py-2.5 text-center font-semibold text-white">
                  Xem chi tiết đơn thuê
                </Link>
              </div>
            ) : !sandboxTx ? (
              <button
                type="button"
                disabled={busy || !order}
                onClick={startPayment}
                className="block w-full rounded-lg bg-carent py-3 text-center text-sm font-semibold text-white hover:bg-[#0d244f] disabled:opacity-50"
              >
                {busy ? 'Đang khởi tạo…' : `Thanh toán ${order ? formatVnd(order.total_amount) : ''}`}
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                <p className="font-bold text-amber-900">Chế độ Sandbox cục bộ (chưa điền key VNPay)</p>
                <p className="text-amber-800">Mã giao dịch: {sandboxTx.txn_ref}</p>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button type="button" disabled={busy} onClick={() => finishSandbox(true)} className="rounded-lg bg-emerald-600 py-2 font-semibold text-white">
                    Thành công
                  </button>
                  <button type="button" disabled={busy} onClick={() => finishSandbox(false)} className="rounded-lg bg-red-600 py-2 font-semibold text-white">
                    Thất bại
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
