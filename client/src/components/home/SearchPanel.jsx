import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SearchPanel() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [seats, setSeats] = useState('');

  function submit(event) {
    event.preventDefault();
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (pickup) qs.set('from', pickup);
    if (dropoff) qs.set('to', dropoff);
    if (seats) qs.set('seats', seats);
    navigate(`/cars${qs.toString() ? `?${qs.toString()}` : ''}`);
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_12px_35px_rgba(20,47,99,0.08)] sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Bạn muốn đi đâu?</h2>
        <span className="text-xs text-slate-400">Thuê xe tự lái · Đà Nẵng &amp; Quảng Nam</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr_1fr_1fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs text-slate-500">Tên xe hoặc hãng xe</span>
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Mazda, Toyota, VinFast..."
            className="h-12 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-slate-500">Ngày giờ nhận</span>
          <input
            type="datetime-local"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            className="h-12 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-slate-500">Ngày giờ trả</span>
          <input
            type="datetime-local"
            value={dropoff}
            onChange={(e) => setDropoff(e.target.value)}
            className="h-12 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-carent"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-slate-500">Loại xe</span>
          <select
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="h-12 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-carent"
          >
            <option value="">Tất cả loại xe</option>
            <option value="5">4–5 chỗ</option>
            <option value="7">7 chỗ</option>
          </select>
        </label>
        <button className="mt-auto flex h-12 items-center justify-center rounded-lg bg-carent px-6 text-sm font-semibold text-white transition hover:bg-[#0d244f]">
          Tìm xe
        </button>
      </div>
    </form>
  );
}
