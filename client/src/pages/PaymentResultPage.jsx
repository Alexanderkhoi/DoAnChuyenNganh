import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/home/Navbar.jsx';
import Footer from '../components/home/Footer.jsx';
import { getBookingDetail } from '../lib/bookingApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';

export default function PaymentResultPage({ success = true }) {
  const [params] = useSearchParams();
  const txnRef = params.get('txnRef') || '—';
  const orderId = params.get('orderId');
  const amount = params.get('amount');
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!orderId) return;
    getBookingDetail(orderId)
      .then((res) => setOrder(res.order || null))
      .catch(() => setOrder(null));
  }, [orderId]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 lg:px-8">
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-center text-xs">
          <span className="text-emerald-700">1. Chọn xe</span>
          <span className="text-emerald-700">2. Thông tin thuê</span>
          <span className={`font-bold ${success ? 'text-emerald-700' : 'text-red-600'}`}>3. Thanh toán</span>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${success ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            {success ? 'Đã thanh toán' : 'Chưa hoàn tất'}
          </span>

          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            {success ? 'Thanh toán thành công' : 'Thanh toán chưa thành công'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {success ? 'Đơn thuê đã được xác nhận. Chúc bạn một hành trình tốt đẹp!' : 'Giao dịch chưa được hoàn tất.'}
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
            <div className="space-y-2 text-slate-600">
              <div className="flex justify-between"><span>Mã giao dịch</span><span className="font-semibold text-slate-800">{txnRef}</span></div>
              <div className="flex justify-between"><span>Số tiền</span><span className="font-semibold text-slate-900">{amount ? formatVnd(amount) : order ? formatVnd(order.total_amount) : '—'}</span></div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-left text-xs">
            <h2 className="text-sm font-bold text-slate-900">Tóm tắt xe thuê</h2>
            {order ? (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {order.vehicle_image && (
                  <img src={resolveAssetUrl(order.vehicle_image)} alt={order.vehicle_name} className="h-16 w-24 rounded-lg object-cover" />
                )}
                <div className="flex-1 space-y-1 text-slate-600">
                  <p className="text-sm font-bold text-slate-900">{order.vehicle_name}</p>
                  <p>Mã đơn: <span className="font-semibold text-slate-800">{order.code}</span> · {order.days} ngày</p>
                  <p>Nhận xe: {formatDateTime(order.start_at)} · Trả xe: {formatDateTime(order.end_at)}</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-slate-500">
                {orderId ? `Đơn thuê #${orderId}` : 'Xem chi tiết xe thuê trong mục Đơn thuê của tôi.'}
              </p>
            )}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {success ? (
              <>
                <Link to={orderId ? `/orders/${orderId}` : '/orders'} className="rounded-lg bg-carent py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f]">
                  Xem đơn thuê
                </Link>
                <Link to="/" className="rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:border-carent">
                  Về trang chủ
                </Link>
              </>
            ) : (
              <>
                <Link to={orderId ? `/payment?orderId=${orderId}` : '/orders'} className="rounded-lg bg-carent py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f]">
                  Thử lại
                </Link>
                <Link to="/orders" className="rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:border-carent">
                  Xem đơn thuê
                </Link>
              </>
            )}
          </div>

          <p className="mt-5 text-xs text-slate-500">
            <Link to="/contact" className="font-semibold text-carent hover:underline">
              Cần hỗ trợ? Liên hệ CARRENT AI
            </Link>
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
