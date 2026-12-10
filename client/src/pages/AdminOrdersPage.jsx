import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getAllBookings } from '../lib/adminApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';

const TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'PAID', label: 'Đã thanh toán' },
  { id: 'RENTING', label: 'Đang thuê' },
  { id: 'RETURN_REQUESTED', label: 'Yêu cầu trả xe' },
  { id: 'COMPLETED', label: 'Hoàn thành' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];

export default function AdminOrdersPage({ mode }) {
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [orders, setOrders] = useState([]);
  const basePath = mode === 'staff' ? '/staff/orders' : '/admin/orders';

  useEffect(() => {
    getAllBookings({ status, q }).then((res) => setOrders(res.orders || [])).catch(() => {});
  }, [status, q]);

  function exportCsv() {
    const headers = ['Mã đơn', 'Khách hàng', 'Số điện thoại', 'Xe thuê', 'Biển số', 'Bắt đầu', 'Kết thúc', 'Tổng tiền', 'Trạng thái'];
    const rows = orders.map((o) => [
      o.code,
      o.customer_name,
      o.customer_phone,
      o.vehicle_name,
      o.license_plate,
      formatDateTime(o.start_at),
      formatDateTime(o.end_at),
      o.total_amount ?? 0,
      o.status,
    ]);
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don-thue-${status.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const orderStats = {
    total: orders.length,
    processing: orders.filter((o) => ['PENDING_PAYMENT', 'PAID', 'RETURN_REQUESTED'].includes(o.status)).length,
    renting: orders.filter((o) => o.status === 'RENTING').length,
    completed: orders.filter((o) => o.status === 'COMPLETED').length,
  };

  return (
    <AdminLayout breadcrumb="Quản lý đơn thuê" mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý đơn thuê</h1>
          <p className="mt-1 text-xs text-slate-500">Theo dõi và xử lý toàn bộ hành trình thuê xe của khách hàng.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={orders.length === 0}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Xuất CSV
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Tổng đơn hiển thị</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{orderStats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Chờ / Cần xử lý</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">{orderStats.processing}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Đang thuê</p>
          <p className="mt-2 text-2xl font-extrabold text-carent">{orderStats.renting}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Hoàn thành</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">{orderStats.completed}</p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-3">
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã đơn, tên khách hàng hoặc biển số xe..." className="h-10 w-72 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-carent" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatus(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${status === tab.id ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-3 font-semibold">Mã đơn</th>
                <th className="pb-3 font-semibold">Khách hàng</th>
                <th className="pb-3 font-semibold">Xe thuê</th>
                <th className="pb-3 font-semibold">Thời gian thuê</th>
                <th className="pb-3 font-semibold">Tổng tiền</th>
                <th className="pb-3 font-semibold">Trạng thái</th>
                <th className="pb-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr><td colSpan="7" className="py-10 text-center text-slate-400">Chưa có đơn thuê nào.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-bold text-slate-900">{o.code}</td>
                    <td className="py-3"><p className="font-semibold">{o.customer_name}</p><p className="text-[11px] text-slate-400">{o.customer_phone}</p></td>
                    <td className="py-3"><p className="font-semibold">{o.vehicle_name}</p><p className="text-[11px] text-slate-400">{o.license_plate}</p></td>
                    <td className="py-3 text-slate-500">{formatDateTime(o.start_at)} – {formatDateTime(o.end_at)}</td>
                    <td className="py-3 font-bold">{formatVnd(o.total_amount)}</td>
                    <td className="py-3">{o.status}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`${basePath}/${o.id}`} className="font-semibold text-carent hover:underline">
                          Chi tiết
                        </Link>
                        {o.status === 'PAID' && (
                          <Link
                            to={`${basePath}/${o.id}?action=handover`}
                            className="rounded-md bg-carent px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0d244f]"
                          >
                            Bàn giao xe
                          </Link>
                        )}
                        {(o.status === 'RENTING' || o.status === 'RETURN_REQUESTED') && (
                          <Link
                            to={`${basePath}/${o.id}?action=return`}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold text-white ${
                              o.status === 'RETURN_REQUESTED' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                          >
                            Xác nhận trả xe
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}
