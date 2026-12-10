import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getCarTypes } from '../lib/carApi.js';
import { createCarType, deleteCarType } from '../lib/adminApi.js';

export default function AdminCarTypesPage() {
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({ name: '', seats: 5, description: '' });

  function load() {
    getCarTypes().then((res) => setTypes(res.carTypes || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function addType(e) {
    e.preventDefault();
    await createCarType(form);
    setForm({ name: '', seats: 5, description: '' });
    load();
  }

  return (
    <AdminLayout breadcrumb="Loại xe">
      <h1 className="text-2xl font-bold text-slate-900">Quản lý loại xe</h1>
      <p className="mt-1 text-xs text-slate-500">Phân loại xe phục vụ tìm kiếm và báo cáo.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <form onSubmit={addType} className="h-fit rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Thêm loại xe mới</h2>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Tên loại xe *</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Số chỗ mặc định</span><input type="number" value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Mô tả</span><textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 p-3 text-sm" /></label>
          <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Thêm loại xe</button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="pb-3 font-semibold">Loại xe</th>
                <th className="pb-3 font-semibold">Số chỗ</th>
                <th className="pb-3 font-semibold">Mô tả</th>
                <th className="pb-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {types.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 font-bold text-slate-900">{t.name}</td>
                  <td className="py-3">{t.seats}</td>
                  <td className="py-3 text-slate-500">{t.description}</td>
                  <td className="py-3">
                    <button type="button" onClick={() => deleteCarType(t.id).then(load)} className="rounded border border-red-200 px-2.5 py-1 text-[11px] text-red-600">
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AdminLayout>
  );
}
