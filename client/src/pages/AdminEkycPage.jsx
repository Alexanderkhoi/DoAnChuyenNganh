import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getEkycSubmissions } from '../lib/adminApi.js';
import { formatDateTime } from '../lib/api.js';

export default function AdminEkycPage({ mode }) {
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const basePath = mode === 'staff' ? '/staff/ekyc' : '/admin/ekyc';

  useEffect(() => {
    getEkycSubmissions({ status, q })
      .then((res) => {
        setSubmissions(res.submissions || []);
        if (res.stats) setStats(res.stats);
      })
      .catch(() => {});
  }, [status, q]);

  return (
    <AdminLayout breadcrumb="Hồ sơ eKYC" mode={mode}>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Duyệt hồ sơ eKYC</h1>
        <p className="mt-1 text-xs text-slate-500">Kiểm tra giấy tờ và xác minh danh tính trước khi khách hàng thuê xe.</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Tổng hồ sơ</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Chờ duyệt</p><p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.pending}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Đã duyệt</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.approved}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Bị từ chối</p><p className="mt-2 text-2xl font-extrabold text-red-600">{stats.rejected}</p></div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap gap-3">
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên hoặc mã hồ sơ..." className="h-10 w-64 rounded-lg border border-slate-200 px-3 text-xs outline-none" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none">
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Bị từ chối</option>
          </select>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-3 font-semibold">Khách hàng</th>
                <th className="pb-3 font-semibold">Số CCCD</th>
                <th className="pb-3 font-semibold">Ngày gửi</th>
                <th className="pb-3 font-semibold">Trạng thái</th>
                <th className="pb-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.length === 0 ? (
                <tr><td colSpan="5" className="py-10 text-center text-slate-400">Chưa có hồ sơ eKYC nào.</td></tr>
              ) : (
                submissions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3"><p className="font-bold text-slate-900">{s.full_name}</p><p className="text-[11px] text-slate-400">{s.code} · {s.user_email}</p></td>
                    <td className="py-3">{s.id_number}</td>
                    <td className="py-3 text-slate-500">{formatDateTime(s.created_at)}</td>
                    <td className="py-3">{s.status}</td>
                    <td className="py-3"><Link to={`${basePath}/${s.id}`} className="font-semibold text-carent hover:underline">Xem hồ sơ</Link></td>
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
