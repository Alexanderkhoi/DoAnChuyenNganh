export default function SuccessPanel({ user, onLogout }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-green-50 text-2xl text-green-700">✓</div>
      <h1 className="text-xl font-bold tracking-tight">Xin chào, {user.fullName}!</h1>
      <p className="mt-2 text-sm text-slate-500">Tài khoản Carent AI của bạn đã sẵn sàng.</p>
      <p className="my-5 text-sm text-slate-700">{user.email}</p>
      <button onClick={onLogout} className="w-full rounded-md bg-carent px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0d244f]">Đăng xuất</button>
    </div>
  );
}
