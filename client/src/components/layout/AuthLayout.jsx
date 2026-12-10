import { Link, Outlet, useLocation } from 'react-router-dom';

export default function AuthLayout() {
  const { pathname } = useLocation();
  const isRegister = pathname === '/register';

  return (
    <div className="flex min-h-screen flex-col px-3 sm:px-[26px]">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-1 sm:px-[26px]">
        <Link to="/login" className="text-[15px] font-extrabold tracking-tight text-[#102a59]">
          CARRENT <span className="rounded bg-carent px-1 py-0.5 align-[2px] text-[9px] text-white">AI</span>
        </Link>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 sm:text-[13px]">
          {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}
          <Link className="font-bold text-carent hover:underline" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Đăng nhập' : 'Đăng ký'}
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-1 py-8 sm:px-4 sm:py-12">
        <Outlet />
      </main>
      <footer className="pb-5 text-center text-[11px] text-slate-400 sm:pb-[22px] sm:text-xs">
        © 2026 CARRENT AI. Mọi hành trình, một lựa chọn tốt.
      </footer>
    </div>
  );
}
