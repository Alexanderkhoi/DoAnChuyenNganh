import { useEffect, useState } from 'react';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import { getMyNotifications, markAllNotificationsRead, markNotificationRead } from '../lib/extraApi.js';
import { formatDateTime } from '../lib/api.js';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  function load() {
    getMyNotifications()
      .then((res) => {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AccountLayout
      title="Thông báo hệ thống"
      subtitle={`Bạn có ${unreadCount} thông báo chưa đọc.`}
      headerRight={
        unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead().then(load)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-carent"
          >
            Đánh dấu đã đọc tất cả
          </button>
        )
      }
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        {notifications.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">Chưa có thông báo nào.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${n.is_read ? 'text-slate-700' : 'text-carent'}`}>{n.title}</span>
                    {!n.is_read && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-carent">Mới</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.sent_at)}</p>
                </div>
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id).then(load)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600"
                  >
                    Đã đọc
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </AccountLayout>
  );
}
