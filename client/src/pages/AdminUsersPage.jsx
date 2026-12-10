import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { createAdminUser, getAdminUsersList, getStaffCustomers, updateUserRole, updateUserStatus } from '../lib/adminApi.js';
import { ROLE_LABELS, ROLES } from '../lib/roles.js';

export default function AdminUsersPage({ mode }) {
  const isStaffView = mode === 'staff';
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', role: ROLES.STAFF, password: '' });
  const [error, setError] = useState('');

  function load() {
    if (isStaffView) {
      getStaffCustomers(q).then((res) => setUsers(res.customers || [])).catch(() => {});
    } else {
      getAdminUsersList({ q, role: roleFilter }).then((res) => setUsers(res.users || [])).catch(() => {});
    }
  }

  useEffect(() => {
    load();
  }, [q, roleFilter, isStaffView]);

  async function handleCreateStaff(e) {
    e.preventDefault();
    setError('');
    try {
      await createAdminUser(form);
      setAddOpen(false);
      setForm({ fullName: '', email: '', phone: '', role: ROLES.STAFF, password: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRoleChange(id, nextRole) {
    setError('');
    try {
      await updateUserRole(id, nextRole);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusToggle(u) {
    setError('');
    try {
      await updateUserStatus(u.id, !u.isActive);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const userStats = {
    total: users.length,
    verifiedCustomers: users.filter((u) => (u.ekycStatus || u.ekyc_status) === 'APPROVED').length,
    staffAndAdmin: users.filter((u) => u.role === ROLES.STAFF || u.role === ROLES.ADMIN).length,
    locked: users.filter((u) => u.isActive === false).length,
  };

  const roleTabs = [
    { id: '', label: 'Tất cả', count: users.length },
    { id: ROLES.CUSTOMER, label: 'Khách hàng', count: users.filter((u) => u.role === ROLES.CUSTOMER).length },
    { id: ROLES.STAFF, label: 'Nhân viên', count: users.filter((u) => u.role === ROLES.STAFF).length },
    { id: ROLES.ADMIN, label: 'Quản trị viên', count: users.filter((u) => u.role === ROLES.ADMIN).length },
  ];

  return (
    <AdminLayout breadcrumb={isStaffView ? 'Danh sách khách hàng' : 'Quản lý người dùng'} mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{isStaffView ? 'Danh sách khách hàng' : 'Quản lý người dùng'}</h1>
          <p className="mt-1 text-xs text-slate-500">
            {isStaffView ? 'Tra cứu thông tin và trạng thái eKYC của khách hàng.' : 'Quản lý hồ sơ, xác minh danh tính và phân quyền tài khoản.'}
          </p>
        </div>
        {!isStaffView && (
          <button type="button" onClick={() => setAddOpen(true)} className="rounded-lg bg-carent px-4 py-2.5 text-xs font-semibold text-white">
            Thêm nhân viên
          </button>
        )}
      </div>

      {!isStaffView && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Tổng người dùng</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{userStats.total}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Khách hàng đã xác minh</p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">{userStats.verifiedCustomers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Nhân sự hệ thống</p>
            <p className="mt-2 text-2xl font-extrabold text-carent">{userStats.staffAndAdmin}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Tài khoản đã khóa</p>
            <p className="mt-2 text-2xl font-extrabold text-red-600">{userStats.locked}</p>
          </div>
        </div>
      )}

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm họ tên, email hoặc số điện thoại..." className="h-10 w-64 rounded-lg border border-slate-200 px-3 text-xs outline-none" />
          {!isStaffView && (
            <div className="flex flex-wrap gap-2">
              {roleTabs.map((tab) => (
                <button
                  key={tab.id || 'ALL'}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    roleFilter === tab.id ? 'bg-carent text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-3 font-semibold">Người dùng</th>
                <th className="pb-3 font-semibold">Email</th>
                <th className="pb-3 font-semibold">Số điện thoại</th>
                {!isStaffView && <th className="pb-3 font-semibold">Vai trò</th>}
                <th className="pb-3 font-semibold">Trạng thái eKYC</th>
                {!isStaffView && <th className="pb-3 font-semibold">Tài khoản</th>}
                {!isStaffView && <th className="pb-3 font-semibold">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr><td colSpan="7" className="py-10 text-center text-slate-400">Chưa có dữ liệu.</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 font-bold text-slate-900">{u.fullName || u.full_name}</td>
                    <td className="py-3">{u.email}</td>
                    <td className="py-3">{u.phone || '—'}</td>
                    {!isStaffView && (
                      <td className="py-3">
                        <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="rounded border border-slate-200 bg-white px-2 py-1 text-xs">
                          <option value={ROLES.CUSTOMER}>{ROLE_LABELS[ROLES.CUSTOMER]}</option>
                          <option value={ROLES.STAFF}>{ROLE_LABELS[ROLES.STAFF]}</option>
                          <option value={ROLES.ADMIN}>{ROLE_LABELS[ROLES.ADMIN]}</option>
                        </select>
                      </td>
                    )}
                    <td className="py-3">{u.ekycStatus || u.ekyc_status || 'NONE'}</td>
                    {!isStaffView && <td className="py-3">{u.isActive ? 'Hoạt động' : 'Đã khóa'}</td>}
                    {!isStaffView && (
                      <td className="py-3">
                        <button type="button" onClick={() => handleStatusToggle(u)} className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium">
                          {u.isActive ? 'Khóa' : 'Mở khóa'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Thêm nhân viên</h2>
            <form onSubmit={handleCreateStaff} className="mt-4 space-y-4">
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Họ và tên *</span><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Email *</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Số điện thoại</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Mật khẩu khởi tạo *</span><input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Vai trò *</span>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option value={ROLES.STAFF}>Nhân viên</option>
                  <option value={ROLES.ADMIN}>Quản trị viên</option>
                </select>
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Hủy</button>
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Tạo tài khoản</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
