import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import {
  assignStaffChat,
  closeStaffChat,
  getStaffChats,
  getSupportTicketDetail,
  getSupportTickets,
  replySupportTicket,
  sendStaffChatMessage,
} from '../lib/adminApi.js';
import { getChatMessages } from '../lib/chatApi.js';
import { formatDateTime } from '../lib/api.js';

export default function StaffSupportPage({ mode, initialTab = 'tickets' }) {
  const location = useLocation();
  const resolvedInitialTab = location.pathname === '/staff/chats' ? 'chat' : initialTab;
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);

  // Support tickets state
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessages, setTicketMessages] = useState([]);
  const [ticketReply, setTicketReply] = useState('');

  // Live chat state
  const [sessions, setSessions] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatReply, setChatReply] = useState('');

  useEffect(() => {
    setActiveTab(location.pathname === '/staff/chats' ? 'chat' : initialTab);
  }, [initialTab, location.pathname]);

  function loadTickets() {
    getSupportTickets()
      .then((res) => setTickets(res.tickets || []))
      .catch(() => {});
  }

  function loadTicketDetail(id) {
    getSupportTicketDetail(id)
      .then((res) => {
        setSelectedTicket(res.ticket);
        setTicketMessages(res.messages || []);
      })
      .catch(() => {});
  }

  function loadSessions() {
    getStaffChats('ALL')
      .then((res) => setSessions(res.sessions || []))
      .catch(() => {});
  }

  function loadChatMessages(pubId) {
    getChatMessages(pubId)
      .then((res) => {
        setChatMessages(res.messages || []);
        setSelectedChat(res.session);
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadTickets();
    loadSessions();
  }, []);

  async function sendTicketReply(e) {
    e.preventDefault();
    if (!selectedTicket || !ticketReply.trim()) return;
    await replySupportTicket(selectedTicket.id, ticketReply.trim());
    setTicketReply('');
    loadTicketDetail(selectedTicket.id);
    loadTickets();
  }

  async function handleAssignChat() {
    if (!selectedChat) return;
    await assignStaffChat(selectedChat.id);
    loadSessions();
    loadChatMessages(selectedChat.public_id);
  }

  async function handleSendChat(e) {
    e.preventDefault();
    if (!selectedChat || !chatReply.trim()) return;
    await sendStaffChatMessage(selectedChat.id, chatReply.trim());
    setChatReply('');
    loadChatMessages(selectedChat.public_id);
  }

  async function handleCloseChat() {
    if (!selectedChat) return;
    await closeStaffChat(selectedChat.id);
    loadSessions();
    loadChatMessages(selectedChat.public_id);
  }

  return (
    <AdminLayout breadcrumb={activeTab === 'chat' ? 'Hỗ trợ & Chat / Chat trực tuyến' : 'Hỗ trợ & Chat / Ticket hỗ trợ'} mode={mode}>
      <h1 className="text-2xl font-bold text-slate-900">Hỗ trợ &amp; Tư vấn khách hàng</h1>
      <p className="mt-1 text-xs text-slate-500">
        Tiếp nhận chat trực tuyến từ chatbot CARRENT AI và phản hồi các ticket hỗ trợ từ khách hàng.
      </p>

      <div className="mt-5 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'chat' ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Chat trực tuyến ({sessions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'tickets' ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Ticket hỗ trợ ({tickets.length})
        </button>
      </div>

      {activeTab === 'chat' ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            {sessions.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400">Chưa có cuộc trò chuyện nào.</p>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadChatMessages(s.public_id)}
                  className={`block w-full rounded-xl border p-3 text-left text-xs ${
                    selectedChat?.id === s.id ? 'border-carent bg-blue-50/50' : 'border-slate-100 hover:bg-slate-50'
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
            {!selectedChat ? (
              <div className="grid flex-1 place-items-center text-xs text-slate-400">
                Chọn một cuộc trò chuyện để xem chi tiết.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      Phiên #{selectedChat.id} · {selectedChat.status}
                    </p>
                    <p className="text-slate-400">Bắt đầu: {formatDateTime(selectedChat.created_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    {selectedChat.status === 'WAITING_STAFF' && (
                      <button
                        type="button"
                        onClick={handleAssignChat}
                        className="rounded-lg bg-carent px-3 py-1.5 font-semibold text-white"
                      >
                        Tiếp nhận
                      </button>
                    )}
                    {selectedChat.status !== 'CLOSED' && (
                      <button
                        type="button"
                        onClick={handleCloseChat}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700"
                      >
                        Đóng phiên
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5 text-xs">
                  {chatMessages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${m.role === 'staff' ? 'items-end' : 'items-start'}`}>
                      <span className="mb-1 text-[10px] font-semibold text-slate-400">{m.role.toUpperCase()}</span>
                      <div
                        className={`max-w-[75%] whitespace-pre-line rounded-xl px-3.5 py-2.5 ${
                          m.role === 'staff' ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendChat} className="flex gap-2 border-t border-slate-100 p-4">
                  <input
                    value={chatReply}
                    onChange={(e) => setChatReply(e.target.value)}
                    placeholder="Nhập phản hồi tới khách hàng..."
                    className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                  />
                  <button type="submit" className="h-10 rounded-lg bg-carent px-4 text-xs font-semibold text-white">
                    Gửi
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            {tickets.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400">Chưa có yêu cầu hỗ trợ nào.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => loadTicketDetail(t.id)}
                  className={`block w-full rounded-xl border p-3 text-left text-xs ${
                    selectedTicket?.id === t.id ? 'border-carent bg-blue-50/50' : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-bold text-slate-900">{t.subject}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {t.name} · {t.status}
                  </p>
                </button>
              ))
            )}
          </aside>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            {!selectedTicket ? (
              <p className="py-12 text-center text-xs text-slate-400">Chọn một ticket để xem và phản hồi.</p>
            ) : (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">{selectedTicket.subject}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedTicket.name} ({selectedTicket.email}) · {formatDateTime(selectedTicket.created_at)}
                  </p>
                </div>
                <div className="space-y-3">
                  {ticketMessages.map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                      <p className="font-bold text-slate-700">
                        {m.sender_role} · {formatDateTime(m.created_at)}
                      </p>
                      <p className="mt-1 text-slate-600">{m.body}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendTicketReply} className="flex gap-2 pt-2">
                  <input
                    value={ticketReply}
                    onChange={(e) => setTicketReply(e.target.value)}
                    placeholder="Nhập câu trả lời..."
                    className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-xs"
                  />
                  <button type="submit" className="h-10 rounded-lg bg-carent px-4 text-xs font-semibold text-white">
                    Gửi phản hồi
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
