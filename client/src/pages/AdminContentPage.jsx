import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getFaqs, getPolicies } from '../lib/contentApi.js';
import { createFaq, deleteFaq, updatePolicyPage } from '../lib/adminApi.js';

export default function AdminContentPage() {
  const [policies, setPolicies] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [selected, setSelected] = useState(null);
  const [faqForm, setFaqForm] = useState({ question: '', answer: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function load() {
    getPolicies().then((res) => {
      setPolicies(res.policies || []);
      if (!selected && res.policies?.[0]) setSelected({ ...res.policies[0] });
    }).catch(() => {});
    getFaqs().then((res) => setFaqs(res.faqs || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function savePolicy(e) {
    e.preventDefault();
    if (!selected) return;
    setError('');
    setNotice('');
    try {
      await updatePolicyPage(selected.slug, { title: selected.title, body: selected.body });
      setNotice(`Đã cập nhật "${selected.title}".`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addFaq(e) {
    e.preventDefault();
    setError('');
    try {
      await createFaq(faqForm);
      setFaqForm({ question: '', answer: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AdminLayout breadcrumb="Nội dung & Chính sách">
      <h1 className="text-2xl font-bold text-slate-900">Quản lý nội dung &amp; chính sách</h1>
      <p className="mt-1 text-xs text-slate-500">Chỉnh sửa điều kiện thuê xe, chính sách hủy, tiền cọc, liên hệ và câu hỏi thường gặp.</p>

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 space-y-1">
          {policies.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => setSelected({ ...p })}
              className={`block w-full rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                selected?.slug === p.slug ? 'bg-carent text-white' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {p.title}
            </button>
          ))}
        </aside>

        <div className="space-y-6">
          {selected && (
            <form onSubmit={savePolicy} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Chỉnh sửa trang: {selected.slug}</h2>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Tiêu đề</span><input required value={selected.title} onChange={(e) => setSelected({ ...selected, title: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Nội dung</span><textarea rows="6" value={selected.body} onChange={(e) => setSelected({ ...selected, body: e.target.value })} className="w-full rounded-lg border border-slate-200 p-3 text-sm" /></label>
              <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Lưu nội dung</button>
            </form>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Câu hỏi thường gặp (FAQ)</h2>
            <form onSubmit={addFaq} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <input required placeholder="Câu hỏi..." value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className="h-10 rounded-lg border border-slate-200 px-3 text-xs" />
              <input required placeholder="Câu trả lời..." value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className="h-10 rounded-lg border border-slate-200 px-3 text-xs" />
              <button type="submit" className="h-10 rounded-lg bg-carent px-4 text-xs font-semibold text-white">Thêm FAQ</button>
            </form>
            <div className="divide-y divide-slate-100">
              {faqs.map((f) => (
                <div key={f.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{f.question}</p>
                    <p className="mt-1 text-slate-500">{f.answer}</p>
                  </div>
                  <button type="button" onClick={() => deleteFaq(f.id).then(load)} className="rounded border border-red-200 px-2.5 py-1 text-[11px] text-red-600">Xóa</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
