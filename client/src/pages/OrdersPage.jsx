import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { getMyBookings } from '../lib/bookingApi.js';
import { getMyEkyc } from '../lib/ekycApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { getOrderStatusBadge } from '../lib/statusBadges.js';

const TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'PAID', label: 'Đã thanh toán' },
  { id: 'RENTING', label: 'Đang thuê' },
  { id: 'COMPLETED', label: 'Hoàn thành' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState('ALL');
  const [allOrders, setAllOrders] = useState([]);
  const [ekycStatus, setEkycStatus] = useState('APPROVED');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getMyBookings('ALL').catch(() => ({ orders: [] })),
      getMyEkyc().catch(() => ({ submission: null })),
    ])
      .then(([bRes, eRes]) => {
        setAllOrders(bRes.orders || []);
        setEkycStatus(eRes.submission?.status || 'NONE');
      })
      .finally(() => setLoading(false));
  }, []);

  const orders = activeTab === 'ALL' ? allOrders : allOrders.filter((o) => o.status === activeTab);
  const tabCounts = TABS.reduce((acc, tab) => {
    acc[tab.id] = tab.id === 'ALL' ? allOrders.length : allOrders.filter((o) => o.status === tab.id).length;
    return acc;
  }, {});

  return (
    <AccountLayout
      title="Đơn thuê của tôi"
      subtitle="Theo dõi và quản lý các chuyến đi của bạn tại một nơi."
      headerRight={
        <Link to="/cars" className="rounded-lg bg-carent px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0d244f]">
          Tìm xe mới
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id ? 'bg-carent text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label} ({tabCounts[tab.id] ?? 0})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Đang tải đơn thuê…</div>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">Chưa có đơn thuê nào</p>
            <Link to="/cars" className="mt-4 inline-block rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
              Khám phá xe ngay
            </Link>
          </section>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-4">
                  {order.vehicle_image && <img src={resolveAssetUrl(order.vehicle_image)} alt={order.vehicle_name} className="h-16 w-24 rounded-xl object-cover" />}
                  <div>
                    <p className="text-xs text-slate-400">{order.code}</p>
                    <h2 className="text-base font-bold text-slate-900">{order.vehicle_name}</h2>
                    <p className="mt-1 text-xs text-slate-500">{formatDateTime(order.start_at)} – {formatDateTime(order.end_at)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {(() => {
                    const badge = getOrderStatusBadge(order.status);
                    return (
                      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                    );
                  })()}
                  <span className="text-base font-bold text-slate-900">{formatVnd(order.total_amount)}</span>
                  <Link to={`/orders/${order.id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-carent">
                    Xem chi tiết
                  </Link>
                  {order.status === 'PENDING_PAYMENT' && ekycStatus !== 'APPROVED' && (
                    <Link
                      to={`/ekyc?orderId=${order.id}&code=${encodeURIComponent(order.code)}`}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      Xác thực eKYC ngay
                    </Link>
                  )}
                  {order.status === 'PENDING_PAYMENT' && ekycStatus === 'APPROVED' && (
                    <Link to={`/payment?orderId=${order.id}`} className="rounded-lg bg-carent px-3 py-2 text-xs font-semibold text-white">
                      Thanh toán ngay
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
