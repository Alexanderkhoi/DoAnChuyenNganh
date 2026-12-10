import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import AuthCard from '../components/auth/AuthCard.jsx';
import FormField from '../components/auth/FormField.jsx';
import FormMessage from '../components/auth/FormMessage.jsx';
import PasswordField from '../components/auth/PasswordField.jsx';
import { loginUser, loginWithGoogle } from '../lib/authApi.js';
import { getDefaultRouteForRole } from '../lib/roles.js';
import { validateLoginForm } from '../lib/validation.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const { user, setUser, loading } = useAuth();
  const navigate = useNavigate();
  const change = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));

  useEffect(() => {
    if (!loading && user) navigate(getDefaultRouteForRole(user.role), { replace: true });
  }, [loading, navigate, user]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    const errors = validateLoginForm(form.email, form.password);
    if (errors.length) return setMessage(errors.join('\n'));
    setBusy(true);
    try {
      const data = await loginUser(form);
      setUser(data.user);
      navigate(getDefaultRouteForRole(data.user?.role), { replace: true });
    } catch (error) {
      setMessage(error.message || 'Không kết nối được máy chủ.');
    } finally {
      setBusy(false);
    }
  }

  async function googleSuccess(result) {
    setBusy(true);
    setMessage('');
    try {
      const data = await loginWithGoogle(result.credential);
      setUser(data.user);
      navigate(getDefaultRouteForRole(data.user?.role), { replace: true });
    } catch (error) {
      setMessage(error.message || 'Không kết nối được máy chủ.');
    } finally {
      setBusy(false);
    }
  }

  function submitReset(event) {
    event.preventDefault();
    setResetNotice('Giao diện đặt lại mật khẩu (chưa kết nối chức năng gửi email).');
  }

  if (loading) {
    return (
      <AuthCard>
        <p className="text-sm text-slate-500">Đang kiểm tra phiên đăng nhập…</p>
      </AuthCard>
    );
  }

  return (
    <>
      <AuthCard>
        <h1 className="text-[22px] font-bold leading-tight tracking-tight">Chào mừng trở lại</h1>
        <p className="mb-3 mt-1 text-[13px] leading-5 text-slate-500">Đăng nhập để quản lý đơn thuê và tiếp tục hành trình của bạn.</p>
        <form noValidate onSubmit={submit}>
          <FormField label="Email" type="email" required value={form.email} onChange={change('email')} placeholder="example@gmail.com" autoComplete="email" />
          <PasswordField label="Mật khẩu" value={form.password} onChange={change('password')} placeholder="Nhập mật khẩu" autoComplete="current-password" />
          <div className="my-3.5 flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-500">
              <input type="checkbox" checked={form.remember} onChange={change('remember')} className="accent-carent" />
              Ghi nhớ đăng nhập
            </label>
            <button type="button" className="text-[11px] font-bold text-carent hover:underline" onClick={() => { setResetOpen(true); setResetNotice(''); }}>
              Quên mật khẩu?
            </button>
          </div>
          <button disabled={busy} className="w-full rounded-md bg-carent py-2.5 text-sm font-bold text-white hover:bg-[#0d244f] disabled:cursor-wait disabled:opacity-60">
            {busy ? 'Đang xử lý…' : 'Đăng nhập'}
          </button>
        </form>
        <FormMessage>{message}</FormMessage>
        <div className="my-3 flex items-center gap-3 text-[11px] text-slate-400 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">hoặc</div>
        <div className="flex min-h-10 justify-center">
          <GoogleLogin onSuccess={googleSuccess} onError={() => setMessage('Không thể mở đăng nhập Google.')} text="continue_with" shape="rectangular" size="large" width="320" />
        </div>
      </AuthCard>

      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Đặt lại mật khẩu</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Nhập email đã đăng ký. Chúng tôi sẽ gửi liên kết giúp bạn tạo mật khẩu mới.
                </p>
              </div>
              <button type="button" onClick={() => setResetOpen(false)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                Đóng
              </button>
            </div>
            <form onSubmit={submitReset} className="mt-4 space-y-4">
              <FormField
                label="Email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="ban@email.com"
              />
              {resetNotice && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{resetNotice}</p>}
              <button type="submit" className="w-full rounded-md bg-carent py-2.5 text-sm font-bold text-white hover:bg-[#0d244f]">
                Gửi liên kết đặt lại
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="w-full text-center text-xs font-semibold text-slate-600 hover:text-carent"
              >
                Quay lại đăng nhập
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
