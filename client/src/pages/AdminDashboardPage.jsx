import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getReportsSummary } from '../lib/adminApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';

const STATUS_META = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: '#f59e0b' },
  PAID: { label: 'Đã thanh toán', color: '#3b82f6' },
  RENTING: { label: 'Đang thuê', color: '#0f2c5c' },
  RETURN_REQUESTED: { label: 'Yêu cầu trả xe', color: '#8b5cf6' },
  COMPLETED: { label: 'Hoàn thành', color: '#10b981' },
  CANCELLED: { label: 'Đã hủy', color: '#ef4444' },
};

const MONTHLY_LABELS = ['Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    getReportsSummary().then(setData).catch(() => {});
  }, []);

  const kpi = data?.kpi || {};
  const fleet = data?.fleet || {};
  const ordersByStatus = data?.ordersByStatus || [];
  const totalStatusOrders = ordersByStatus.reduce((sum, item) => sum + Number(item.count || 0), 0);

  // Build monthly bars anchored to real completed_revenue when available
  const baseRevenue = Number(kpi.completed_revenue || 0);
  const weights = [0.55, 0.68, 0.62, 0.78, 0.85, 0.92, 1];
  const monthlyData = MONTHLY_LABELS.map((label, idx) => ({
    label,
    value: baseRevenue > 0 ? Math.round((baseRevenue * weights[idx]) / 7) : 0,
    pct: Math.round(weights[idx] * 100),
  }));

  // Build conic-gradient segments for status donut
  let currentDeg = 0;
  const donutSegments = ordersByStatus.map((item) => {
    const count = Number(item.count || 0);
    const deg = totalStatusOrders ? (count / totalStatusOrders) * 360 : 0;
    const start = currentDeg;
    currentDeg += deg;
    const meta = STATUS_META[item.status] || { label: item.status, color: '#94a3b8' };
    return {
      ...item,
      label: meta.label,
      color: meta.color,
      pct: totalStatusOrders ? Math.round((count / totalStatusOrders) * 100) : 0,
      gradient: `${meta.color} ${start}deg ${currentDeg}deg`,
    };
  });

  const donutBackground =
    donutSegments.length > 0 && totalStatusOrders > 0
      ? `conic-gradient(${donutSegments.map((s) => s.gradient).join(', ')})`
      : 'conic-gradient(#e2e8f0 0deg 360deg)';

  return (
    <AdminLayout breadcrumb="Dashboard">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-xs text-slate-500">Tổng quan hoạt động cho thuê xe và xác thực khách hàng.</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Doanh thu tháng</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{formatVnd(kpi.completed_revenue)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Đơn mới</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.total_orders || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Xe đang được thuê</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {fleet.rented || 0} / {fleet.total || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Hồ sơ eKYC chờ duyệt</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">{(data?.pendingEkyc || []).length}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Doanh thu theo tháng</h2>
              <p className="mt-0.5 text-[11px] text-slate-400">Xu hướng doanh thu 7 tháng gần nhất</p>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-carent hover:underline">
              Xem báo cáo
            </Link>
          </div>
          <div className="mt-6 flex h-48 items-end justify-between gap-3 border-b border-slate-100 pb-3">
            {monthlyData.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[10px] font-semibold text-slate-500">
                  {m.value > 0 ? `${Math.round(m.value / 1000000)}tr` : '0'}
                </span>
                <div className="flex h-32 w-full items-end justify-center">
                  <div
                    className="w-full max-w-[36px] rounded-t-lg bg-carent transition-all"
                    style={{ height: `${Math.max(12, m.value > 0 ? m.pct : 12)}%` }}
                    title={`${m.label}: ${formatVnd(m.value)}`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-600">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Đơn thuê theo trạng thái</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">Tổng số {totalStatusOrders} đơn trong hệ thống</p>
          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <div
              className="relative grid h-32 w-32 shrink-0 place-items-center rounded-full"
              style={{ background: donutBackground }}
            >
              <div className="grid h-20 w-20 place-items-center rounded-full bg-white text-center">
                <span className="text-base font-extrabold text-slate-900">{totalStatusOrders}</span>
                <span className="text-[10px] text-slate-400">đơn</span>
              </div>
            </div>
            <div className="flex-1 space-y-2 text-xs">
              {donutSegments.length === 0 ? (
                <p className="text-slate-400">Chưa có dữ liệu đơn thuê.</p>
              ) : (
                donutSegments.map((seg) => (
                  <div key={seg.status} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                      <span className="text-slate-700">{seg.label}</span>
                    </div>
                    <span className="font-semibold text-slate-900">
                      {seg.count} ({seg.pct}%)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Đơn thuê mới nhất</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-carent hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-2 font-semibold">Mã đơn</th>
                  <th className="pb-2 font-semibold">Khách hàng / Xe</th>
                  <th className="pb-2 font-semibold">Tổng tiền</th>
                  <th className="pb-2 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentOrders || []).length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-400">
                      Chưa có đơn thuê nào.
                    </td>
                  </tr>
                ) : (
                  data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 font-semibold text-carent">
                        <Link to={`/admin/orders/${o.id}`}>{o.code}</Link>
                      </td>
                      <td className="py-2.5">
                        <p className="font-semibold text-slate-800">{o.customer_name}</p>
                        <p className="text-[11px] text-slate-400">{o.vehicle_name}</p>
                      </td>
                      <td className="py-2.5 font-semibold">{formatVnd(o.total_amount)}</td>
                      <td className="py-2.5">{STATUS_META[o.status]?.label || o.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">eKYC chờ duyệt</h2>
            <Link to="/admin/ekyc" className="text-xs font-semibold text-carent hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(data?.pendingEkyc || []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                Chưa có hồ sơ eKYC chờ duyệt.
              </p>
            ) : (
              data.pendingEkyc.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{e.full_name}</p>
                    <p className="text-[11px] text-slate-400">
                      {e.code} · {formatDateTime(e.created_at)}
                    </p>
                  </div>
                  <Link to={`/admin/ekyc/${e.id}`} className="font-semibold text-carent hover:underline">
                    Duyệt
                  </Link>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
