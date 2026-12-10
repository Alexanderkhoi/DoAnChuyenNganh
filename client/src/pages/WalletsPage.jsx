import { useEffect, useState } from 'react';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { deleteWallet, getMyWallets, requestWalletOtp, verifyWalletOtp } from '../lib/extraApi.js';
import { formatDateTime } from '../lib/api.js';

export default function WalletsPage() {
  const [wallets, setWallets] = useState([]);
  const [provider, setProvider] = useState('MOMO');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [accountName, setAccountName] = useState('');
  const [otpSession, setOtpSession] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function load() {
    getMyWallets().then((res) => setWallets(res.wallets || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  async function sendOtp(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await requestWalletOtp({ provider, accountIdentifier, accountName });
      setOtpSession({ ...res.session, hint: res.sandboxOtpHint });
      setSecondsLeft(120);
      setNotice(`Mã OTP (Sandbox): ${res.sandboxOtpHint} — có hiệu lực trong 2 phút.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmOtp(e) {
    e.preventDefault();
    if (!otpSession) return;
    setError('');
    try {
      await verifyWalletOtp({ sessionId: otpSession.id, otpCode });
      setOtpSession(null);
      setOtpCode('');
      setAccountIdentifier('');
      setSecondsLeft(0);
      setNotice('Liên kết ví điện tử thành công.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AccountLayout title="Ví điện tử liên kết" subtitle="Liên kết ví MoMo, ZaloPay, VNPay hoặc VietQR để thanh toán nhanh chóng.">
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Liên kết ví mới (Xác thực OTP 2 phút)</h2>
          {!otpSession ? (
            <form onSubmit={sendOtp} className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Nhà cung cấp</span>
                <select value={provider} onChange={(e) => setProvider(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option value="MOMO">MoMo</option>
                  <option value="ZALOPAY">ZaloPay</option>
                  <option value="VNPAY">VNPay</option>
                  <option value="VIETQR">VietQR</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Số điện thoại / Tài khoản *</span>
                <input required value={accountIdentifier} onChange={(e) => setAccountIdentifier(e.target.value)} placeholder="090xxxxxxx" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Tên chủ ví</span>
                <input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Họ và tên" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
              </label>
              <div className="sm:col-span-3">
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Gửi mã OTP liên kết</button>
              </div>
            </form>
          ) : (
            <form onSubmit={confirmOtp} className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                Nhập mã OTP 6 số để xác nhận liên kết <strong>{otpSession.provider}</strong> ({otpSession.account_identifier}). Còn lại: <strong>{secondsLeft}s</strong>
              </p>
              <div className="flex gap-3">
                <input required maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="Nhập mã OTP" className="h-10 w-48 rounded-lg border border-slate-200 px-3 text-sm" />
                <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Xác nhận</button>
                <button type="button" onClick={() => setOtpSession(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Hủy</button>
              </div>
            </form>
          )}
          {notice && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}
          {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Ví đã liên kết</h2>
          <div className="mt-4 space-y-3">
            {wallets.length === 0 ? (
              <p className="text-xs text-slate-400">Chưa có ví điện tử nào được liên kết.</p>
            ) : (
              wallets.map((w) => (
                <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{w.provider} · {w.account_identifier}</p>
                    <p className="mt-0.5 text-slate-500">{w.account_name} · Liên kết lúc {formatDateTime(w.linked_at)}</p>
                  </div>
                  <button type="button" onClick={() => deleteWallet(w.id).then(load)} className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600">
                    Hủy liên kết
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AccountLayout>
  );
}
