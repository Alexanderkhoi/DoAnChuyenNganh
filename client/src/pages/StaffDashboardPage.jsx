import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { apiRequest } from '../lib/api.js';

export default function StaffDashboardPage() {
  const [stats, setStats] = useState({ totalCars: 0, availableCars: 0, totalBookings: 0, pendingHandover: 0, pendingEkyc: 0 });

  useEffect(() => {
    apiRequest('/staff/overview').then((res) => {
      if (res.stats) setStats(res.stats);
    }).catch(() => {});
  }, []);

  return (
    <AdminLayout breadcrumb="Tổng quan nhân viên" mode="staff">
      <h1 className="text-2xl font-bold text-slate-900">Không gian làm việc Nhân viên</h1>
      <p className="mt-1 text-xs text-slate-500">Theo dõi hồ sơ eKYC chờ duyệt, đơn thuê chờ bàn giao và hỗ trợ khách hàng.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Xe sẵn sàng</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.availableCars} / {stats.totalCars}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Tổng đơn thuê</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalBookings}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Chờ bàn giao xe</p><p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.pendingHandover}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">eKYC chờ duyệt</p><p className="mt-2 text-2xl font-extrabold text-carent">{stats.pendingEkyc}</p></div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link to="/staff/ekyc" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-carent">
          <h2 className="text-sm font-bold text-slate-900">Duyệt hồ sơ eKYC</h2>
          <p className="mt-1 text-xs text-slate-500">Kiểm tra CCCD và GPLX của khách hàng.</p>
        </Link>
        <Link to="/staff/orders" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-carent">
          <h2 className="text-sm font-bold text-slate-900">Quản lý đơn thuê</h2>
          <p className="mt-1 text-xs text-slate-500">Xác nhận bàn giao xe, trả xe và xử lý yêu cầu.</p>
        </Link>
        <Link to="/staff/chats" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-carent">
          <h2 className="text-sm font-bold text-slate-900">Chat &amp; Tư vấn khách hàng</h2>
          <p className="mt-1 text-xs text-slate-500">Tiếp nhận cuộc trò chuyện từ chatbot AI.</p>
        </Link>
      </div>
    </AdminLayout>
  );
}
