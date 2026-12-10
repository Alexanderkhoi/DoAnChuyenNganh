import { useState } from 'react';

export default function PasswordField({ label, value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="mt-3 block">
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      <span className="relative block">
        <input required type={visible ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} className="h-[38px] w-full rounded-md border border-slate-200 px-3 pr-11 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#31568e] focus:ring-4 focus:ring-blue-900/10" />
        <button type="button" onClick={() => setVisible((shown) => !shown)} aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute inset-y-0 right-0 w-10 text-sm text-slate-400 hover:text-slate-700">{visible ? '◉' : '◎'}</button>
      </span>
    </label>
  );
}
