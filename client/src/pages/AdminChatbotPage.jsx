import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getAdminChatbotSettings, updateAdminChatbotSettings } from '../lib/adminApi.js';
import { formatDateTime } from '../lib/api.js';

export default function AdminChatbotPage() {
  const [settings, setSettings] = useState({ enabled: true, greeting: '', suggested_questions: [], system_prompt_extra: '', handoff_hours: '' });
  const [suggestedText, setSuggestedText] = useState('');
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState({ total_sessions: 0, handoff_count: 0, thumbs_up: 0, thumbs_down: 0 });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminChatbotSettings()
      .then((res) => {
        if (res.settings) {
          setSettings(res.settings);
          setSuggestedText((res.settings.suggested_questions || []).join('\n'));
        }
        setSessions(res.sessions || []);
        if (res.stats) setStats(res.stats);
      })
      .catch(() => {});
  }, []);

  async function save(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const suggestedQuestions = suggestedText.split('\n').map((s) => s.trim()).filter(Boolean);
      await updateAdminChatbotSettings({
        enabled: settings.enabled,
        greeting: settings.greeting,
        suggestedQuestions,
        systemPromptExtra: settings.system_prompt_extra,
        handoffHours: settings.handoff_hours,
      });
      setNotice('Đã lưu cấu hình Chatbot AI.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AdminLayout breadcrumb="Chatbot AI">
      <h1 className="text-2xl font-bold text-slate-900">Quản lý Chatbot AI</h1>
      <p className="mt-1 text-xs text-slate-500">Cấu hình lời chào, câu hỏi gợi ý, giờ trực nhân viên và theo dõi nhật ký chat.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Tổng phiên chat</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total_sessions}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Chuyển nhân viên</p><p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.handoff_count}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Đánh giá hữu ích</p><p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.thumbs_up}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Đánh giá chưa đúng</p><p className="mt-2 text-2xl font-extrabold text-red-600">{stats.thumbs_down}</p></div>
      </div>

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Cấu hình chatbot</h2>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={settings.enabled} onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })} className="accent-carent" />
            Bật khung chat trên website
          </label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Lời chào mở đầu</span><textarea rows="2" value={settings.greeting} onChange={(e) => setSettings({ ...settings, greeting: e.target.value })} className="w-full rounded-lg border border-slate-200 p-3 text-xs" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Câu hỏi gợi ý (mỗi dòng 1 câu)</span><textarea rows="4" value={suggestedText} onChange={(e) => setSuggestedText(e.target.value)} className="w-full rounded-lg border border-slate-200 p-3 text-xs" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Hướng dẫn bổ sung cho AI (System Prompt)</span><textarea rows="3" value={settings.system_prompt_extra || ''} onChange={(e) => setSettings({ ...settings, system_prompt_extra: e.target.value })} placeholder="VD: Luôn nhắc khách kiểm tra eKYC trước khi đặt xe..." className="w-full rounded-lg border border-slate-200 p-3 text-xs" /></label>
          <label className="block"><span className="mb-1 block text-xs text-slate-500">Giờ có nhân viên trực</span><input value={settings.handoff_hours} onChange={(e) => setSettings({ ...settings, handoff_hours: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
          <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Lưu cấu hình</button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-bold text-slate-900">Nhật ký phiên chat gần đây</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-2 font-semibold">Khách</th>
                  <th className="pb-2 font-semibold">Trạng thái</th>
                  <th className="pb-2 font-semibold">Số tin</th>
                  <th className="pb-2 font-semibold">Hoạt động cuối</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.length === 0 ? (
                  <tr><td colSpan="4" className="py-8 text-center text-slate-400">Chưa có phiên chat nào.</td></tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-semibold text-slate-800">{s.customer_name || 'Khách vãng lai'}</td>
                      <td className="py-2.5">{s.status}</td>
                      <td className="py-2.5">{s.message_count}</td>
                      <td className="py-2.5 text-slate-500">{formatDateTime(s.last_message_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
