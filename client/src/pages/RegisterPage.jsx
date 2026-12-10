import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthCard from '../components/auth/AuthCard.jsx';
import FormField from '../components/auth/FormField.jsx';
import FormMessage from '../components/auth/FormMessage.jsx';
import PasswordField from '../components/auth/PasswordField.jsx';
import { sendRegistrationOtp, verifyRegistrationOtp } from '../lib/authApi.js';
import { validateRegisterForm } from '../lib/validation.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '', terms: false });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, setUser, loading } = useAuth();
  const navigate = useNavigate();
  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value }));

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true });
  }, [loading, navigate, user]);

  async function sendOtp(event) {
    event?.preventDefault();
    setMessage('');
    const errors = validateRegisterForm(form);
    if (errors.length) return setMessage(errors.join('\n'));
    setBusy(true);
    try {
      const data = await sendRegistrationOtp({ fullName: form.fullName, email: form.email, phone: form.phone, password: form.password });
      setOtpSent(true);
      setMessage(data.message || 'Mã xác nhận đã được gửi đến email của bạn.');
    } catch (error) { setMessage(error.message || 'Không gửi được mã OTP.'); }
    finally { setBusy(false); }
  }

  async function verifyOtp(event) {
    event.preventDefault();
    setMessage('');
    if (!/^\d{6}$/.test(otp.trim())) return setMessage('Nhập mã OTP gồm 6 chữ số.');
    setBusy(true);
    try {
      const data = await verifyRegistrationOtp(form.email, otp.trim());
      setUser(data.user);
      navigate('/', { replace: true });
    } catch (error) { setMessage(error.message || 'Không xác minh được mã OTP.'); }
    finally { setBusy(false); }
  }

  if (loading) return <AuthCard wide><p className="text-sm text-slate-500">Đang kiểm tra phiên đăng nhập…</p></AuthCard>;

  return <AuthCard wide>
    {otpSent ? <>
      <h1 className="text-center text-[22px] font-bold leading-tight tracking-tight">Xác nhận email</h1>
      <p className="mb-5 mt-2 text-center text-[13px] leading-5 text-slate-500">Nhập mã 6 chữ số vừa gửi đến <strong className="text-slate-700">{form.email}</strong>. Mã có hiệu lực trong 10 phút.</p>
      <form noValidate onSubmit={verifyOtp}>
        <FormField label="Mã OTP" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Nhập mã gồm 6 chữ số" />
        <button disabled={busy} className="mt-4 w-full rounded-md bg-carent py-2.5 text-sm font-bold text-white hover:bg-[#0d244f] disabled:cursor-wait disabled:opacity-60">{busy ? 'Đang xác minh…' : 'Xác nhận và tạo tài khoản'}</button>
      </form>
      <FormMessage>{message}</FormMessage>
      <div className="mt-4 flex justify-between text-xs">
        <button type="button" disabled={busy} onClick={() => { setOtpSent(false); setOtp(''); setMessage(''); }} className="font-semibold text-slate-600 hover:text-carent">Sửa thông tin</button>
        <button type="button" disabled={busy} onClick={sendOtp} className="font-semibold text-carent hover:underline">Gửi lại mã</button>
      </div>
    </> : <>
      <h1 className="text-center text-[22px] font-bold leading-tight tracking-tight">Tạo tài khoản CARRENT AI</h1>
      <p className="mb-3 mt-1 text-center text-[13px] leading-5 text-slate-500">Đăng ký để xác thực hồ sơ và đặt xe trực tuyến.</p>
      <form noValidate onSubmit={sendOtp}>
        <FormField label="Họ và tên" required minLength="2" value={form.fullName} onChange={change('fullName')} placeholder="Nhập họ và tên" autoComplete="name" />
        <FormField label="Email" type="email" required value={form.email} onChange={change('email')} placeholder="example@gmail.com" autoComplete="email" />
        <FormField label="Số điện thoại" type="tel" required pattern="[+0-9 ()-]{8,20}" value={form.phone} onChange={change('phone')} placeholder="Nhập số điện thoại" autoComplete="tel" />
        <PasswordField label="Mật khẩu" value={form.password} onChange={change('password')} placeholder="Nhập mật khẩu" autoComplete="new-password" />
        <p className="mt-1.5 text-[11px] text-slate-500">Ít nhất 8 ký tự, có chữ hoa và ký tự đặc biệt.</p>
        <PasswordField label="Xác nhận mật khẩu" value={form.confirm} onChange={change('confirm')} placeholder="Nhập lại mật khẩu" autoComplete="new-password" />
        <label className="my-3.5 flex cursor-pointer items-start gap-1.5 text-[11px] leading-5 text-slate-500"><input type="checkbox" checked={form.terms} onChange={change('terms')} className="mt-1 shrink-0 accent-carent" /><span>Tôi đồng ý với <a href="#terms" className="text-blue-900">Điều khoản thuê xe</a> và <a href="#privacy" className="text-blue-900">Chính sách bảo mật</a></span></label>
        <button disabled={busy} className="w-full rounded-md bg-carent py-2.5 text-sm font-bold text-white hover:bg-[#0d244f] disabled:cursor-wait disabled:opacity-60">{busy ? 'Đang gửi mã…' : 'Gửi mã OTP qua email'}</button>
      </form>
      <FormMessage>{message}</FormMessage>
    </>}
  </AuthCard>;
}
