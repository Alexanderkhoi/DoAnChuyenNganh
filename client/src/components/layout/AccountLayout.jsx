import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../home/Navbar.jsx';
import Footer from '../home/Footer.jsx';
import { logoutUser } from '../../lib/authApi.js';
import { changeMyPassword } from '../../lib/ekycApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AccountLayout({ title, subtitle, headerRight, children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMsg, setPwdMsg] = useState('');

  async function handleLogout() {
    try {
      await logoutUser();
    } catch {
      /* ignore */
    }
    setUser(null);
    navigate('/login');
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setPwdMsg('');
    try {
      const res = await changeMyPassword(pwdForm);
      setPwdMsg(res.message);
      setPwdForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwdMsg(err.message);
    }
  }

  const isEkyc = pathname.startsWith('/ekyc');
  const isOrders = pathname.startsWith('/orders');

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6fb] text-slate-800">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {headerRight}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Tài khoản của tôi</p>
            <nav className="mt-3 space-y-1 text-sm">
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 ${isActive ? 'bg-blue-50 font-semibold text-carent' : 'text-slate-600 hover:bg-slate-50'}`
                }
              >
                Hồ sơ cá nhân
              </NavLink>
              <Link
                to="/ekyc"
                className={`block rounded-lg px-3 py-2.5 ${isEkyc ? 'bg-blue-50 font-semibold text-carent' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Xác thực eKYC
              </Link>
              <Link
                to="/orders"
                className={`block rounded-lg px-3 py-2.5 ${isOrders ? 'bg-blue-50 font-semibold text-carent' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Đơn thuê của tôi
              </Link>
              <NavLink
                to="/wallets"
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 ${isActive ? 'bg-blue-50 font-semibold text-carent' : 'text-slate-600 hover:bg-slate-50'}`
                }
              >
                Ví liên kết
              </NavLink>
              <button
                type="button"
                onClick={() => { setPwdMsg(''); setPwdOpen(true); }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-slate-600 hover:bg-slate-50"
              >
                Đổi mật khẩu
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-slate-600 hover:bg-slate-50 hover:text-red-600"
              >
                Đăng xuất
              </button>
            </nav>
          </aside>

          <div>{children}</div>
        </div>
      </main>

      {pwdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
              <button type="button" onClick={() => setPwdOpen(false)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs">
                Đóng
              </button>
            </div>
            <form onSubmit={handlePasswordSave} className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Mật khẩu hiện tại</span>
                <input
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Mật khẩu mới</span>
                <input
                  type="password"
                  required
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none"
                />
              </label>
              {pwdMsg && <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">{pwdMsg}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPwdOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
                  Hủy
                </button>
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
                  Cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
