import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { createAdminPromotion, deleteAdminPromotion, getAdminPromotions, toggleAdminPromotion } from '../lib/extraApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';

export default function AdminPromotionsPage() {
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState({ promoCode: '', discountPercent: 10, maxDiscountAmount: 200000, minBookingValue: 500000, endDate: '' });
  const [error, setError] = useState('');

  function load() {
    getAdminPromotions().then((res) => setPromos(res.promotions || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await createAdminPromotion(form);
      setForm({ promoCode: '', discountPercent: 10, maxDiscountAmount: 200000, minBookingValue: 500000, endDate: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AdminLayout breadcrumb="Khuyến mãi & Voucher">
      <h1 className="text-2xl font-bold text-slate-900">Quản lý khuyến mãi &amp; Voucher</h1>
      <p className="mt-1 text-xs text-slate-500">Tạo và quản lý mã giảm giá cho đơn thuê xe.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <form onSubmit={handleCreate} className="h-fit rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Tạo mã khuyến mãi mới</h2>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Mã Voucher *</span><input required value={form.promoCode} onChange={(e) => setForm({ ...form, promoCode: e.target.value.toUpperCase() })} placeholder="CARRENT10" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="mb-1 block text-xs text-slate-500">Giảm (%) *</span><input required type="number" min="1" max="100" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
            <label className="block"><span className="mb-1 block text-xs text-slate-500">Giảm tối đa (VND)</span><input type="number" value={form.maxDiscountAmount} onChange={(e) => setForm({ ...form, maxDiscountAmount: Number(e.target.value) })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          </div>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Đơn tối thiểu (VND)</span><input type="number" value={form.minBookingValue} onChange={(e) => setForm({ ...form, minBookingValue: Number(e.target.value) })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Ngày hết hạn</span><input type="datetime-local" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          {error && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
          <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Tạo mã</button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-3 font-semibold">Mã</th>
                  <th className="pb-3 font-semibold">Giảm</th>
                  <th className="pb-3 font-semibold">Tối đa</th>
                  <th className="pb-3 font-semibold">Hạn dùng</th>
                  <th className="pb-3 font-semibold">Trạng thái</th>
                  <th className="pb-3 font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {promos.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-bold text-slate-900">{p.promo_code}</td>
                    <td className="py-3">{p.discount_percent}%</td>
                    <td className="py-3">{formatVnd(p.max_discount_amount)}</td>
                    <td className="py-3 text-slate-500">{p.end_date ? formatDateTime(p.end_date) : 'Không giới hạn'}</td>
                    <td className="py-3">{p.is_active ? 'Đang bật' : 'Tạm tắt'}</td>
                    <td className="py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => toggleAdminPromotion(p.id, !p.is_active).then(load)} className="rounded border border-slate-200 px-2.5 py-1 text-[11px]">
                          {p.is_active ? 'Tắt' : 'Bật'}
                        </button>
                        <button type="button" onClick={() => deleteAdminPromotion(p.id).then(load)} className="rounded border border-red-200 px-2.5 py-1 text-[11px] text-red-600">
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
