import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { logoutUser } from '../../lib/authApi.js';
import { formatDateTime } from '../../lib/api.js';
import { getMyNotifications, markAllNotificationsRead, markNotificationRead } from '../../lib/extraApi.js';
import { ROLES, isStaffOrAdmin } from '../../lib/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';

const links = [
  { label: 'Trang chủ', to: '/' },
  { label: 'Thuê xe', to: '/cars' },
  { label: 'Hướng dẫn thuê xe', to: '/guide' },
  { label: 'Chính sách', to: '/policies' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);
  const { user, setUser } = useAuth();

  function loadNotifications() {
    if (!user) return;
    getMyNotifications()
      .then((res) => {
        const list = res.notifications || [];
        setNotifications(list);
        setUnreadCount(typeof res.unreadCount === 'number' ? res.unreadCount : list.filter((item) => !item.is_read).length);
      })
      .catch(() => {});
  }

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifOpen(false);
      return;
    }
    loadNotifications();
  }, [user]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setNotifOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  async function handleReadOne(item) {
    if (item.is_read) return;
    try {
      await markNotificationRead(item.id);
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      /* ignore */
    }
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  }

  async function logout() {
    try {
      await logoutUser();
      setUser(null);
    } catch {
      /* ignore */
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-[#102a59]">
          <span className="text-base font-extrabold tracking-tight">
            CARRENT <span className="rounded bg-carent px-1.5 py-0.5 text-[10px] font-bold text-white">AI</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `py-1 text-sm font-medium transition hover:text-carent ${
                  isActive ? 'border-b-2 border-carent font-semibold text-carent' : 'text-slate-500'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          {user && isStaffOrAdmin(user.role) && (
            <NavLink
              to={user.role === ROLES.ADMIN ? '/admin' : '/staff'}
              className={({ isActive }) =>
                `py-1 text-sm font-semibold transition ${
                  isActive ? 'border-b-2 border-amber-700 text-amber-700' : 'text-amber-700 hover:underline'
                }`
              }
            >
              {user.role === ROLES.ADMIN ? 'Quản trị' : 'Nhân viên'}
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next) loadNotifications();
                  }}
                  aria-label="Thông báo"
                  aria-expanded={notifOpen}
                  title="Thông báo"
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition ${
                    notifOpen
                      ? 'border-carent/50 bg-blue-50 text-carent'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-carent/40 hover:bg-blue-50/70 hover:text-carent'
                  }`}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                    <path d="M12 2a2 2 0 0 0-2 2v.34A7.002 7.002 0 0 0 5 11v4.38l-1.55 2.33A1 1 0 0 0 4.28 19h15.44a1 1 0 0 0 .83-1.29L19 15.38V11a7.002 7.002 0 0 0-5-6.66V4a2 2 0 0 0-2-2Zm-2.5 18a2.5 2.5 0 0 0 5 0h-5Z" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl sm:w-96">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-bold text-slate-900">Thông báo của bạn</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleReadAll}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Đánh dấu đã đọc
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-400">Chưa có thông báo nào.</p>
                    ) : (
                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleReadOne(n)}
                            className={`block w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                              n.is_read ? 'bg-white' : 'bg-blue-50/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-xs font-bold ${n.is_read ? 'text-slate-700' : 'text-carent'}`}>
                                {n.title}
                              </span>
                              {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">{n.message}</p>
                            <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.sent_at)}</p>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-3 text-xs">
                      <Link
                        to="/orders"
                        onClick={() => setNotifOpen(false)}
                        className="font-semibold text-slate-600 hover:text-carent"
                      >
                        Đơn thuê của tôi
                      </Link>
                      <Link
                        to="/ekyc"
                        onClick={() => setNotifOpen(false)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Kiểm tra eKYC
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="group flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-slate-50/90 py-1 pl-1.5 pr-4 shadow-sm transition hover:border-carent/40 hover:bg-blue-50/70"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-blue-100 text-xs font-extrabold text-violet-700 ring-1 ring-violet-200/80">
                  {user.fullName?.trim()?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-44 truncate text-sm font-bold tracking-tight text-slate-800 transition group-hover:text-carent">
                  {user.fullName}
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-carent">
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-carent px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0d244f]"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 md:hidden"
          aria-expanded={menuOpen}
        >
          {menuOpen ? 'Đóng' : 'Menu'}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-5 pb-4 md:hidden">
          <nav className="flex flex-col">
            {links.map((link) => (
              <Link onClick={() => setMenuOpen(false)} key={link.to} to={link.to} className="py-3 text-sm text-slate-700">
                {link.label}
              </Link>
            ))}
            {user && (
              <>
                <Link onClick={() => setMenuOpen(false)} to="/profile" className="py-3 text-sm text-slate-700">
                  Hồ sơ cá nhân
                </Link>
                <Link onClick={() => setMenuOpen(false)} to="/orders" className="py-3 text-sm text-slate-700">
                  Đơn thuê của tôi
                </Link>
                <Link onClick={() => setMenuOpen(false)} to="/notifications" className="py-3 text-sm text-slate-700">
                  Thông báo {unreadCount > 0 ? `(${unreadCount})` : ''}
                </Link>
              </>
            )}
            {user && isStaffOrAdmin(user.role) && (
              <Link onClick={() => setMenuOpen(false)} to={user.role === ROLES.ADMIN ? '/admin' : '/staff'} className="py-3 text-sm font-semibold text-amber-700">
                {user.role === ROLES.ADMIN ? 'Trang Quản trị' : 'Trang Nhân viên'}
              </Link>
            )}
          </nav>
          <div className="flex gap-3 border-t border-slate-100 pt-3">
            {user ? (
              <>
                <span className="flex-1 self-center truncate text-sm font-medium text-slate-700">{user.fullName}</span>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="flex-1 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link onClick={() => setMenuOpen(false)} to="/login" className="flex-1 rounded-lg border border-slate-200 py-2.5 text-center text-sm font-semibold">
                  Đăng nhập
                </Link>
                <Link onClick={() => setMenuOpen(false)} to="/register" className="flex-1 rounded-lg bg-carent py-2.5 text-center text-sm font-semibold text-white">
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
