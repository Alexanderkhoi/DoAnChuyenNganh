import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getAdminPayments } from '../lib/adminApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';

const TX_STATUS_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'SUCCESS', label: 'Thành công' },
  { id: 'PENDING', label: 'Chờ xử lý' },
  { id: 'FAILED', label: 'Thất bại' },
  { id: 'REFUNDED', label: 'Hoàn tiền' },
];

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({ total_collected: 0, success_count: 0, pending_count: 0, total_refunded: 0 });
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');

  useEffect(() => {
    getAdminPayments({ status, q })
      .then((res) => {
        setTransactions(res.transactions || []);
        if (res.stats) setStats(res.stats);
      })
      .catch(() => {});
  }, [status, q]);

  function exportCsv() {
    const headers = ['Mã giao dịch', 'Mã đơn', 'Khách hàng', 'Phương thức', 'Số tiền', 'Thời gian', 'Trạng thái'];
    const rows = transactions.map((t) => [
      t.txn_ref,
      t.order_code,
      t.customer_name,
      t.provider,
      t.amount ?? 0,
      formatDateTime(t.created_at),
      t.status,
    ]);
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `giao-dich-${status.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminLayout breadcrumb="Giao dịch thanh toán">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý giao dịch thanh toán</h1>
          <p className="mt-1 text-xs text-slate-500">Theo dõi thanh toán, đối soát và hoàn tiền trong một nơi.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={transactions.length === 0}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Xuất CSV
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Tổng thu thành công</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{formatVnd(stats.total_collected)}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Giao dịch thành công</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.success_count}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Đang chờ xử lý</p><p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.pending_count}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Đã hoàn tiền</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{formatVnd(stats.total_refunded)}</p></div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã giao dịch hoặc mã đơn..." className="h-10 w-64 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-carent" />
          <div className="flex flex-wrap gap-2">
            {TX_STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatus(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  status === tab.id ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-3 font-semibold">Mã giao dịch</th>
                <th className="pb-3 font-semibold">Mã đơn</th>
                <th className="pb-3 font-semibold">Khách hàng</th>
                <th className="pb-3 font-semibold">Phương thức</th>
                <th className="pb-3 font-semibold">Số tiền</th>
                <th className="pb-3 font-semibold">Thời gian</th>
                <th className="pb-3 font-semibold">Trạng thái</th>
                <th className="pb-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr><td colSpan="8" className="py-10 text-center text-slate-400">Chưa có giao dịch thanh toán nào.</td></tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 font-bold text-slate-900">{t.txn_ref}</td>
                    <td className="py-3">{t.order_code}</td>
                    <td className="py-3">{t.customer_name}</td>
                    <td className="py-3">{t.provider}</td>
                    <td className="py-3 font-bold">{formatVnd(t.amount)}</td>
                    <td className="py-3 text-slate-500">{formatDateTime(t.created_at)}</td>
                    <td className="py-3">{t.status}</td>
                    <td className="py-3"><Link to={`/admin/transactions/${t.id}`} className="font-semibold text-carent hover:underline">Chi tiết</Link></td>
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
