import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/roles.js';

const STAFF_LINKS = [
  { label: 'Tổng quan', to: '/staff' },
  { label: 'Khách hàng', to: '/staff/customers' },
  { label: 'Quản lý xe', to: '/staff/cars' },
  { label: 'Đơn thuê', to: '/staff/orders' },
  { label: 'Hồ sơ eKYC', to: '/staff/ekyc' },
  { label: 'Hỗ trợ & Chat', to: '/staff/support' },
];

const ADMIN_LINKS = [
  { label: 'Dashboard', to: '/admin' },
  { label: 'Quản lý xe', to: '/admin/cars' },
  { label: 'Đơn thuê', to: '/admin/orders' },
  { label: 'Hồ sơ eKYC', to: '/admin/ekyc' },
  { label: 'Thanh toán', to: '/admin/transactions' },
  { label: 'Khuyến mãi', to: '/admin/promotions' },
  { label: 'Người dùng', to: '/admin/users' },
  { label: 'Báo cáo', to: '/admin/reports' },
  { label: 'Nội dung & Chính sách', to: '/admin/content' },
  { label: 'Chatbot AI', to: '/admin/chatbot' },
  { label: 'Hỗ trợ & Chat', to: '/staff/support' },
];

export default function AdminLayout({ children, breadcrumb, mode }) {
  const { user } = useAuth();
  const isStaffMode = mode === 'staff' || user?.role === ROLES.STAFF;
  const links = isStaffMode ? STAFF_LINKS : ADMIN_LINKS;

  return (
    <div className="flex min-h-screen bg-[#f4f6fa] text-slate-800">
      <aside className="hidden w-60 shrink-0 flex-col justify-between bg-[#0f1e3d] text-white lg:flex">
        <div>
          <div className="border-b border-white/10 px-5 py-5">
            <Link to="/" className="text-base font-extrabold tracking-tight text-white">
              CARRENT <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]">AI</span>
            </Link>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-blue-200/60">
              {isStaffMode ? 'Không gian nhân viên' : 'Không gian quản trị'}
            </p>
          </div>
          <nav className="space-y-1 px-3 py-4">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin' || item.to === '/staff'}
                className={({ isActive }) =>
                  `block rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-blue-600 text-white' : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4 text-xs text-blue-100/70">
          <Link to="/" className="block rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-white/10">
            Về trang chủ
          </Link>
          <p className="mt-3 text-center text-[10px] text-blue-200/50">© 2026 CARRENT AI</p>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">Trung tâm vận hành</span>
            {breadcrumb && <span>/ {breadcrumb}</span>}
          </div>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
            {user?.fullName || (isStaffMode ? 'Nhân viên' : 'Quản trị viên')}
          </span>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin' || item.to === '/staff'}
              className={({ isActive }) =>
                `rounded-lg px-2.5 py-1.5 text-xs font-medium ${isActive ? 'bg-carent text-white' : 'bg-slate-100 text-slate-700'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
