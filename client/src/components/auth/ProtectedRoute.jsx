import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABELS, getDefaultRouteForRole } from '../../lib/roles.js';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <p className="text-sm font-medium text-slate-600">Đang kiểm tra quyền truy cập…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles?.length && !allowedRoles.includes(user.role)) {
    const fallback = getDefaultRouteForRole(user.role);
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-xl text-rose-600">
            🔒
          </div>
          <h1 className="text-lg font-bold text-slate-900">Không có quyền truy cập</h1>
          <p className="mt-2 text-sm text-slate-600">
            Tài khoản của bạn đang ở vai trò{' '}
            <span className="font-semibold text-slate-800">{ROLE_LABELS[user.role] || user.role}</span>, không đủ quyền
            mở trang này.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to={fallback}
              className="rounded-lg bg-carent px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f]"
            >
              Về trang của bạn
            </Link>
            <Link
              to="/"
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-carent hover:text-carent"
            >
              Trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
