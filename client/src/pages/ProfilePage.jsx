import { useEffect, useState } from 'react';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { changeMyPassword, getMyProfile, updateMyProfile } from '../lib/ekycApi.js';
import { useAuth } from '../context/AuthContext.jsx';

const EKYC_LABELS = {
  NONE: { text: 'Chưa xác thực eKYC', style: 'bg-slate-100 text-slate-600' },
  DRAFT: { text: 'Chưa hoàn tất xác nhận', style: 'bg-amber-50 text-amber-700' },
  PENDING: { text: 'eKYC đang chờ duyệt', style: 'bg-amber-50 text-amber-800' },
  APPROVED: { text: 'eKYC đã xác thực', style: 'bg-emerald-50 text-emerald-700' },
  REJECTED: { text: 'eKYC bị từ chối', style: 'bg-red-50 text-red-700' },
};

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [ekycStatus, setEkycStatus] = useState('NONE');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMsg, setPwdMsg] = useState('');

  useEffect(() => {
    getMyProfile()
      .then((res) => {
        const p = res.profile;
        setFullName(p.fullName || '');
        setEmail(p.email || '');
        setPhone(p.phone || '');
        setAddress(p.address || '');
        setEkycStatus(p.ekycStatus || 'NONE');
      })
      .catch(() => {});
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await updateMyProfile({ fullName, phone, address });
      setNotice(res.message || 'Cập nhật thông tin thành công');
      if (user) setUser({ ...user, fullName, phone });
    } catch (err) {
      setError(err.message);
    }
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

  const badge = EKYC_LABELS[ekycStatus] || EKYC_LABELS.NONE;

  return (
    <AccountLayout title="Hồ sơ cá nhân" subtitle="Quản lý thông tin cá nhân và bảo mật tài khoản của bạn.">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-sm font-bold text-carent">
              {fullName ? fullName.slice(0, 2).toUpperCase() : 'ND'}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{fullName || user?.fullName || 'Người dùng'}</h2>
              <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.style}`}>
                {badge.text}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-5">
            <h3 className="text-sm font-bold text-slate-900">Thông tin cá nhân</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Họ và tên</span>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
                  <span>Email</span>
                  <span className="text-[11px] font-normal text-slate-400">Chỉ đọc</span>
                </span>
                <input type="email" readOnly value={email} className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 outline-none" />
                <span className="mt-1 block text-[11px] text-slate-400">Email đăng nhập không thể chỉnh sửa.</span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Số điện thoại</span>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Địa chỉ</span>
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent" />
              </label>
            </div>
            <div className="mt-5 flex justify-end">
              <button type="submit" className="rounded-lg bg-carent px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d244f]">
                Lưu thay đổi
              </button>
            </div>
          </form>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Bảo mật tài khoản</h3>
            <p className="mt-1 text-xs text-slate-500">Sử dụng mật khẩu mạnh và không chia sẻ với người khác.</p>
          </div>
          <button type="button" onClick={() => { setPwdMsg(''); setPwdOpen(true); }} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-carent">
            Đổi mật khẩu
          </button>
        </section>

        {error && (
          <div className="flex max-w-sm items-center justify-between rounded-xl border border-red-200 bg-white px-4 py-3 text-xs font-medium text-red-700 shadow-sm">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="ml-4 text-slate-400 hover:text-slate-600">Đóng</button>
          </div>
        )}

        {notice && (
          <div className="flex max-w-sm items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-emerald-700 shadow-sm">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="ml-4 text-slate-400 hover:text-slate-600">Đóng</button>
          </div>
        )}
      </div>

      {pwdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
              <button type="button" onClick={() => setPwdOpen(false)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs">Đóng</button>
            </div>
            <form onSubmit={handlePasswordSave} className="mt-4 space-y-4">
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Mật khẩu hiện tại</span><input type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Mật khẩu mới</span><input type="password" required value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none" /></label>
              {pwdMsg && <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">{pwdMsg}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPwdOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Hủy</button>
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Cập nhật</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
