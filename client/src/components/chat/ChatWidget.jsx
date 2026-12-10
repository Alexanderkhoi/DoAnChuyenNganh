import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  createChatSession,
  getChatMessages,
  getChatSettings,
  requestChatHandoff,
  sendChatFeedback,
  sendChatMessage,
} from '../../lib/chatApi.js';
import { formatVnd, resolveAssetUrl } from '../../lib/api.js';

export default function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState({ enabled: true, greeting: '', suggested_questions: [] });
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('carrent_chat_session') || '');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('BOT');
  const bottomRef = useRef(null);

  useEffect(() => {
    getChatSettings().then((res) => {
      if (res.settings) setSettings(res.settings);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!open || !sessionId) return;
    getChatMessages(sessionId)
      .then((res) => {
        setMessages(res.messages || []);
        setStatus(res.session?.status || 'BOT');
      })
      .catch(() => {
        localStorage.removeItem('carrent_chat_session');
        setSessionId('');
      });
  }, [open, sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (pathname.startsWith('/admin') || pathname.startsWith('/staff') || settings.enabled === false) {
    return null;
  }

  async function ensureSession() {
    if (sessionId) return sessionId;
    const res = await createChatSession(pathname);
    const id = res.session.public_id;
    localStorage.setItem('carrent_chat_session', id);
    setSessionId(id);
    return id;
  }

  async function handleSend(text) {
    const content = String(text ?? input).trim();
    if (!content || busy) return;
    setInput('');
    setBusy(true);
    try {
      const id = await ensureSession();
      const res = await sendChatMessage(id, content);
      setMessages((prev) => [
        ...prev,
        res.userMessage,
        ...(res.assistantMessage ? [{ ...res.assistantMessage, cars: res.cars }] : []),
      ]);
      if (res.handedOff) setStatus('WAITING_STAFF');
    } catch (err) {
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: 'assistant', content: err.message }]);
    } finally {
      setBusy(false);
    }
  }

  async function handleHandoff() {
    if (busy) return;
    setBusy(true);
    try {
      const id = await ensureSession();
      await requestChatHandoff(id);
      setStatus('WAITING_STAFF');
      const res = await getChatMessages(id);
      setMessages(res.messages || []);
    } finally {
      setBusy(false);
    }
  }

  async function handleFeedback(msgId, fb) {
    try {
      await sendChatFeedback(msgId, fb);
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: fb } : m)));
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <div className="flex flex-col items-end gap-2.5">
          <a
            href="https://zalo.me/0375839301"
            target="_blank"
            rel="noreferrer"
            aria-label="Chat Zalo 0375 839 301"
            className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0068ff] to-[#0099ff] py-2 pl-2 pr-4 text-xs font-bold text-white shadow-[0_8px_22px_rgba(0,104,255,0.35)] ring-2 ring-white/90 transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,104,255,0.45)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[10px] font-black tracking-tight text-[#0068ff]">
              Zalo
            </span>
            <span>Chat Zalo</span>
          </a>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#102a59] via-[#173d82] to-[#2353a8] py-2 pl-2 pr-4 text-xs font-bold text-white shadow-[0_10px_28px_rgba(16,42,89,0.4)] ring-2 ring-white/90 transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(16,42,89,0.5)]"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[11px] font-extrabold tracking-tight text-white ring-1 ring-white/30">
              AI
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#102a59]" />
            </span>
            <span>Trợ lý CARRENT AI</span>
          </button>
        </div>
      ) : (
        <div className="flex h-[520px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[390px]">
          <div className="flex items-center justify-between bg-[#102a59] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Trợ lý CARRENT AI</p>
              <p className="text-[11px] text-blue-200">
                {status === 'WAITING_STAFF' ? 'Đang chờ nhân viên hỗ trợ' : status === 'STAFF' ? 'Đang chat với nhân viên' : 'Tư vấn thuê xe tự động'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {status === 'BOT' && (
                <button
                  type="button"
                  onClick={handleHandoff}
                  className="rounded border border-white/25 px-2 py-1 text-[11px] font-medium hover:bg-white/10"
                >
                  Gặp nhân viên
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded border border-white/25 px-2 py-1 text-[11px] font-medium hover:bg-white/10"
              >
                Đóng
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-slate-700">
              {settings.greeting || 'Xin chào! Tôi có thể giúp gì cho bạn?'}
            </div>

            {messages.length === 0 && settings.suggested_questions?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {settings.suggested_questions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-carent hover:border-carent"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) => {
              const cars = m.cars || m.tool_payload?.cars || [];
              const isUser = m.role === 'user';
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-xl px-3.5 py-2.5 leading-5 ${
                      isUser ? 'bg-carent text-white' : 'border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {m.role === 'staff' && <p className="mb-1 text-[10px] font-bold text-blue-700">Nhân viên hỗ trợ</p>}
                    {m.content}
                  </div>
                  {cars.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {cars.map((car) => (
                        <div key={car.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                          {car.image && (
                            <img src={resolveAssetUrl(car.image)} alt={car.name} className="h-12 w-16 rounded-lg object-cover" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-slate-900">{car.name}</p>
                            <p className="text-[11px] text-slate-500">{car.seats} chỗ · {formatVnd(car.price_per_day)}/ngày</p>
                          </div>
                          <Link
                            to={`/cars/${car.slug || car.id}`}
                            onClick={() => setOpen(false)}
                            className="shrink-0 rounded-lg bg-carent px-2.5 py-1.5 text-[11px] font-semibold text-white"
                          >
                            Xem xe
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.role === 'assistant' && typeof m.id === 'number' && (
                    <div className="mt-1 flex gap-2 text-[10px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => handleFeedback(m.id, 'UP')}
                        className={m.feedback === 'UP' ? 'font-bold text-emerald-700' : 'hover:text-slate-600'}
                      >
                        Hữu ích
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(m.id, 'DOWN')}
                        className={m.feedback === 'DOWN' ? 'font-bold text-red-600' : 'hover:text-slate-600'}
                      >
                        Chưa đúng
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-carent"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-10 rounded-lg bg-carent px-4 text-xs font-semibold text-white hover:bg-[#0d244f] disabled:opacity-50"
            >
              Gửi
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
