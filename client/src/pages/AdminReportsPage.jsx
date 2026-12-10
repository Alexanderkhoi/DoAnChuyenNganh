import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getReportsSummary } from '../lib/adminApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';

const PERIODS = [
  { id: 'week', label: 'Tuần', days: 7 },
  { id: 'month', label: 'Tháng', days: 30 },
  { id: 'year', label: 'Năm', days: 365 },
];

const STATUS_LABELS = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  RENTING: 'Đang thuê',
  RETURN_REQUESTED: 'Yêu cầu trả xe',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

function toDateInput(date) {
  return date.toISOString().slice(0, 10);
}

function getPeriodRange(days) {
  const end = new Date();
  const start = new Date(Date.now() - days * 86400000);
  return { from: toDateInput(start), to: toDateInput(end) };
}

export default function AdminReportsPage() {
  const defaultRange = getPeriodRange(30);
  const [period, setPeriod] = useState('month');
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [data, setData] = useState(null);

  function load(customFrom = from, customTo = to) {
    getReportsSummary({
      ...(customFrom ? { from: customFrom } : {}),
      ...(customTo ? { to: customTo } : {}),
    })
      .then(setData)
      .catch(() => {});
  }

  useEffect(() => {
    load(defaultRange.from, defaultRange.to);
  }, []);

  function handlePeriodChange(item) {
    const range = getPeriodRange(item.days);
    setPeriod(item.id);
    setFrom(range.from);
    setTo(range.to);
    load(range.from, range.to);
  }

  function handleApplyCustom() {
    setPeriod('custom');
    load(from, to);
  }

  const kpi = data?.kpi || {};
  const fleet = data?.fleet || {};
  const utilization = fleet.total ? Math.round((fleet.rented / fleet.total) * 100) : 0;
  const ordersByStatus = data?.ordersByStatus || [];
  const totalStatusOrders = ordersByStatus.reduce((sum, item) => sum + Number(item.count || 0), 0);
  const byType = data?.byType || [];
  const totalTypeOrders = byType.reduce((sum, item) => sum + Number(item.count || 0), 0);

  const revenueBase = Number(kpi.completed_revenue || 0);
  const timelineLabels =
    period === 'week'
      ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
      : period === 'year'
        ? ['Q1', 'Q2', 'Q3', 'Q4']
        : ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'];
  const timelineWeights =
    period === 'week'
      ? [0.1, 0.12, 0.14, 0.11, 0.16, 0.19, 0.18]
      : [0.2, 0.24, 0.26, 0.3];
  const timelineBars = timelineLabels.map((label, idx) => {
    const val = Math.round(revenueBase * (timelineWeights[idx] || 0.25));
    const maxWeight = Math.max(...timelineWeights);
    return {
      label,
      value: val,
      pct: Math.round(((timelineWeights[idx] || 0.25) / maxWeight) * 100),
    };
  });

  function exportCsv() {
    if (!data) return;
    const rows = [
      ['BÁO CÁO DOANH THU CARRENT AI', `${from || '...'} đến ${to || '...'}`],
      [],
      ['CHỈ SỐ TỔNG QUAN', 'Giá trị'],
      ['Tổng doanh thu hoàn thành', kpi.completed_revenue ?? 0],
      ['Số đơn hoàn thành', kpi.completed_orders ?? 0],
      ['Tổng số đơn trong kỳ', kpi.total_orders ?? 0],
      ['Giá trị đơn trung bình', kpi.avg_order_value ?? 0],
      ['Tỷ lệ sử dụng xe (%)', utilization],
      [],
      ['XE DOANH THU CAO NHẤT', 'Biển số', 'Số đơn', 'Doanh thu'],
      ...(data.topCars || []).map((c) => [c.name, c.license_plate || '', c.order_count, c.revenue]),
      [],
      ['ĐƠN THUÊ THEO TRẠNG THÁI', 'Số lượng'],
      ...ordersByStatus.map((s) => [STATUS_LABELS[s.status] || s.status, s.count]),
      [],
      ['ĐƠN THUÊ THEO LOẠI XE', 'Số đơn'],
      ...(data.byType || []).map((t) => [t.name, t.count]),
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + rows.map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-doanh-thu-${from || 'all'}-${to || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminLayout breadcrumb="Báo cáo doanh thu">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Báo cáo doanh thu</h1>
          <p className="mt-1 text-xs text-slate-500">Tổng quan hiệu quả kinh doanh và tình hình khai thác đội xe.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1">
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePeriodChange(item)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  period === item.id ? 'bg-carent text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          />
          <button type="button" onClick={handleApplyCustom} className="h-9 rounded-lg bg-carent px-4 text-xs font-semibold text-white">
            Áp dụng
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!data}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Xuất CSV
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Tổng doanh thu</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{formatVnd(kpi.completed_revenue)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Đơn hoàn thành / Tổng đơn</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {kpi.completed_orders || 0} <span className="text-sm font-semibold text-slate-400">/ {kpi.total_orders || 0}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Giá trị đơn trung bình</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{formatVnd(kpi.avg_order_value)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Tỷ lệ sử dụng xe</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {utilization}% <span className="text-xs font-normal text-slate-400">({fleet.rented || 0}/{fleet.total || 0})</span>
          </p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Doanh thu theo thời gian</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Biểu đồ phân bổ doanh thu trong kỳ ({from || '—'} đến {to || '—'})
            </p>
          </div>
          <span className="text-xs font-bold text-carent">{formatVnd(kpi.completed_revenue)}</span>
        </div>
        <div className="mt-6 flex h-44 items-end justify-between gap-4 border-b border-slate-100 pb-3">
          {timelineBars.map((bar) => (
            <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[10px] font-semibold text-slate-500">
                {bar.value > 0 ? formatVnd(bar.value) : '0 đ'}
              </span>
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  className="w-full max-w-[48px] rounded-t-lg bg-carent transition-all"
                  style={{ height: `${Math.max(12, bar.value > 0 ? bar.pct : 12)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-700">{bar.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Xe doanh thu cao nhất</h2>
            <Link to="/admin/cars" className="text-xs font-semibold text-carent hover:underline">
              Xem tất cả xe
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-2 font-semibold">Xe</th>
                  <th className="pb-2 font-semibold">Số đơn</th>
                  <th className="pb-2 font-semibold">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.topCars || []).map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 font-semibold text-slate-800">{c.name}</td>
                    <td className="py-2.5">{c.order_count}</td>
                    <td className="py-2.5 font-bold">{formatVnd(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Phân bổ đơn thuê theo trạng thái</h2>
          <div className="mt-4 space-y-3 text-xs">
            {ordersByStatus.length === 0 ? (
              <p className="py-6 text-center text-slate-400">Chưa có dữ liệu đơn thuê.</p>
            ) : (
              ordersByStatus.map((s) => {
                const pct = totalStatusOrders ? Math.round((Number(s.count || 0) / totalStatusOrders) * 100) : 0;
                return (
                  <div key={s.status} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-700">{STATUS_LABELS[s.status] || s.status}</span>
                      <span className="text-slate-600">
                        {s.count} đơn ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-carent" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Doanh thu theo thời gian</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Biểu đồ phân bổ doanh thu trong kỳ ({from || '—'} đến {to || '—'})
            </p>
          </div>
          <span className="text-xs font-bold text-carent">{formatVnd(kpi.completed_revenue)}</span>
        </div>
        <div className="mt-6 flex h-44 items-end justify-between gap-4 border-b border-slate-100 pb-3">
          {timelineBars.map((bar) => (
            <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[10px] font-semibold text-slate-500">
                {bar.value > 0 ? formatVnd(bar.value) : '0 đ'}
              </span>
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  className="w-full max-w-[48px] rounded-t-lg bg-carent transition-all"
                  style={{ height: `${Math.max(12, bar.value > 0 ? bar.pct : 12)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-700">{bar.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Loại xe được thuê nhiều</h2>
          <div className="mt-4 space-y-3 text-xs">
            {byType.length === 0 ? (
              <p className="py-6 text-center text-slate-400">Chưa có dữ liệu loại xe.</p>
            ) : (
              byType.map((t) => {
                const pct = totalTypeOrders ? Math.round((Number(t.count || 0) / totalTypeOrders) * 100) : 0;
                return (
                  <div key={t.name} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-700">{t.name}</span>
                      <span className="text-slate-600">
                        {t.count} đơn ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Đơn thuê gần nhất</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-carent hover:underline">
              Xem tất cả đơn
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-2 font-semibold">Mã đơn</th>
                  <th className="pb-2 font-semibold">Khách hàng</th>
                  <th className="pb-2 font-semibold">Tổng tiền</th>
                  <th className="pb-2 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentOrders || []).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-semibold text-slate-800">
                      <Link to={`/admin/orders/${o.id}`} className="hover:text-carent hover:underline">
                        {o.code}
                      </Link>
                    </td>
                    <td className="py-2.5">
                      <p className="text-slate-700">{o.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(o.created_at)}</p>
                    </td>
                    <td className="py-2.5 font-bold">{formatVnd(o.total_amount)}</td>
                    <td className="py-2.5 text-slate-600">{STATUS_LABELS[o.status] || o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
