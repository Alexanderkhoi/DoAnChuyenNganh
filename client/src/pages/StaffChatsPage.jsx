import { useEffect, useState } from 'react';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { assignStaffChat, closeStaffChat, getStaffChats, sendStaffChatMessage } from '../lib/adminApi.js';
import { getChatMessages } from '../lib/chatApi.js';
import { formatDateTime } from '../lib/api.js';

export default function StaffChatsPage() {
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');

  function loadSessions() {
    getStaffChats('ALL').then((res) => setSessions(res.sessions || [])).catch(() => {});
  }

  function loadMessages(pubId) {
    getChatMessages(pubId).then((res) => {
      setMessages(res.messages || []);
      setSelected(res.session);
    }).catch(() => {});
  }

  useEffect(() => {
    loadSessions();
  }, []);

  async function handleAssign() {
    if (!selected) return;
    await assignStaffChat(selected.id);
    loadSessions();
    loadMessages(selected.public_id);
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    await sendStaffChatMessage(selected.id, reply.trim());
    setReply('');
    loadMessages(selected.public_id);
  }

  async function handleClose() {
    if (!selected) return;
    await closeStaffChat(selected.id);
    loadSessions();
    loadMessages(selected.public_id);
  }

  return (
    <AdminLayout breadcrumb="Chat khách hàng" mode="staff">
      <h1 className="text-2xl font-bold text-slate-900">Hỗ trợ chat trực tuyến</h1>
      <p className="mt-1 text-xs text-slate-500">Tiếp nhận các cuộc trò chuyện được chuyển từ chatbot CARRENT AI.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          {sessions.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-400">Chưa có cuộc trò chuyện nào.</p>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadMessages(s.public_id)}
                className={`block w-full rounded-xl border p-3 text-left text-xs ${
                  selected?.id === s.id ? 'border-carent bg-blue-50/50' : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{s.customer_name || 'Khách vãng lai'}</span>
                  <span className="text-[10px] text-carent">{s.status}</span>
                </div>
                <p className="mt-1 truncate text-slate-500">{s.last_message || '—'}</p>
              </button>
            ))
          )}
        </aside>

        <section className="flex h-[540px] flex-col rounded-2xl border border-slate-200 bg-white">
          {!selected ? (
            <div className="grid flex-1 place-items-center text-xs text-slate-400">Chọn một cuộc trò chuyện để xem chi tiết.</div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 text-xs">
                <div>
                  <p className="font-bold text-slate-900">Phiên #{selected.id} · {selected.status}</p>
                  <p className="text-slate-400">Bắt đầu: {formatDateTime(selected.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  {selected.status === 'WAITING_STAFF' && (
                    <button type="button" onClick={handleAssign} className="rounded-lg bg-carent px-3 py-1.5 font-semibold text-white">Tiếp nhận</button>
                  )}
                  {selected.status !== 'CLOSED' && (
                    <button type="button" onClick={handleClose} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700">Đóng phiên</button>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5 text-xs">
                {messages.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.role === 'staff' ? 'items-end' : 'items-start'}`}>
                    <span className="mb-1 text-[10px] font-semibold text-slate-400">{m.role.toUpperCase()}</span>
                    <div className={`max-w-[75%] whitespace-pre-line rounded-xl px-3.5 py-2.5 ${m.role === 'staff' ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-4">
                <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Nhập phản hồi tới khách hàng..." className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-xs outline-none" />
                <button type="submit" className="h-10 rounded-lg bg-carent px-4 text-xs font-semibold text-white">Gửi</button>
              </form>
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
