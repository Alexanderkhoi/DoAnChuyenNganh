import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AccountLayout from '../components/layout/AccountLayout.jsx';
import OrderTimeline from '../components/orders/OrderTimeline.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getBookingDetail, submitBookingRequest } from '../lib/bookingApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { getOrderStatusBadge } from '../lib/statusBadges.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [extendOpen, setExtendOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  const [newEndAt, setNewEndAt] = useState('');
  const [cancelReason, setCancelReason] = useState('Thay đổi kế hoạch di chuyển');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  function load() {
    getBookingDetail(id)
      .then((res) => setData(res))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function sendRequest(type) {
    setError('');
    setNotice('');
    if (type === 'EXTEND' && !newEndAt) {
      setError('Vui lòng chọn thời gian trả xe mới.');
      return;
    }
    try {
      await submitBookingRequest(id, {
        type,
        reason: type === 'CANCEL' ? cancelReason : '',
        note,
        newEndAt: type === 'EXTEND' ? newEndAt : undefined,
      });
      setExtendOpen(false);
      setCancelOpen(false);
      setReturnOpen(false);
      setNote('');
      setNotice('Đã gửi yêu cầu thành công.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const order = data?.order;
  const orderStatus = getOrderStatusBadge(order?.status);

  return (
    <AccountLayout
      title="Chi tiết đơn thuê"
      subtitle={`Mã đơn: ${order?.code || '—'} · Ngày tạo: ${formatDateTime(order?.created_at)}`}
      headerRight={
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${orderStatus.className}`}>
          {orderStatus.label}
        </span>
      }
    >
      <div className="space-y-6">
        <div className="text-xs text-slate-500">
          <Link to="/orders" className="hover:text-carent">Đơn thuê của tôi</Link> / <span className="font-medium text-slate-800">Chi tiết đơn thuê</span>
        </div>

        {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
        {order?.status === 'RETURN_REQUESTED' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
            Bạn đã gửi yêu cầu trả xe. Nhân viên đang kiểm tra xe, đối soát phụ phí và sẽ xác nhận hoàn thành đơn + hoàn cọc.
          </div>
        )}

        {order && (
          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-5">
                  {order.vehicle_image && <img src={resolveAssetUrl(order.vehicle_image)} alt={order.vehicle_name} className="h-20 w-32 rounded-xl object-cover" />}
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{order.vehicle_name}</h2>
                    <p className="mt-1 text-xs text-slate-500">{order.seats} chỗ · {order.transmission} · {order.fuel}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                  <div><p className="text-slate-400">Nhận xe</p><p className="mt-1 font-semibold text-slate-800">{formatDateTime(order.start_at)}</p></div>
                  <div><p className="text-slate-400">Trả xe</p><p className="mt-1 font-semibold text-slate-800">{formatDateTime(order.end_at)}</p></div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Thông tin người thuê</h2>
                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-slate-400">Họ và tên</p>
                    <p className="mt-1 font-semibold text-slate-800">{order.customer_name || user?.full_name || user?.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Số điện thoại</p>
                    <p className="mt-1 font-semibold text-slate-800">{order.customer_phone || user?.phone || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Email</p>
                    <p className="mt-1 font-semibold text-slate-800">{order.customer_email || user?.email || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Địa điểm nhận / trả xe</p>
                    <p className="mt-1 font-semibold text-slate-800">{order.pickup_address || 'Nhận tại chi nhánh'}</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Ghi chú</h2>
                <p className="mt-2 text-xs leading-5 text-slate-600">
                  {order.note || order.notes || 'Không có ghi chú thêm cho đơn thuê này.'}
                </p>
              </section>

              <OrderTimeline order={order} payments={data.payments} />

              {(data.requests || []).length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-sm font-bold text-slate-900">Yêu cầu đã gửi</h2>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {data.requests.map((reqItem) => (
                      <div key={reqItem.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <div>
                          <p className="font-bold text-slate-800">
                            {reqItem.type === 'CANCEL' ? 'Yêu cầu hủy đơn' : reqItem.type === 'EXTEND' ? 'Yêu cầu gia hạn' : 'Yêu cầu trả xe'}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            {reqItem.reason || reqItem.note || formatDateTime(reqItem.created_at)}
                          </p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          reqItem.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : reqItem.status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
                        }`}>
                          {reqItem.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Tổng chi phí</h2>
                <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-xs text-slate-600">
                  <div className="flex justify-between"><span>Tiền thuê xe ({order.days} ngày)</span><span>{formatVnd(order.rental_amount)}</span></div>
                  <div className="flex justify-between"><span>Phí giao nhận</span><span>{formatVnd(order.delivery_fee)}</span></div>
                  <div className="flex justify-between"><span>Cọc tài sản (hoàn lại)</span><span>{formatVnd(order.deposit_amount)}</span></div>
                </div>
                <div className="flex items-baseline justify-between py-4">
                  <span className="text-sm font-bold text-slate-900">Tổng thanh toán</span>
                  <span className="text-lg font-extrabold text-carent">{formatVnd(order.total_amount)}</span>
                </div>
                {order.status === 'PENDING_PAYMENT' && (
                  <Link to={`/payment?orderId=${order.id}`} className="block w-full rounded-lg bg-carent py-2.5 text-center text-xs font-semibold text-white">
                    Thanh toán ngay
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="mt-2 block w-full rounded-lg border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-700 hover:border-carent hover:text-carent"
                >
                  Tải biên nhận
                </button>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Quản lý đơn thuê</h2>
                <div className="mt-4 space-y-2">
                  {['PAID', 'RENTING'].includes(order.status) && (
                    <button type="button" onClick={() => setExtendOpen(true)} className="block w-full rounded-lg border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-700 hover:border-carent">
                      Yêu cầu gia hạn
                    </button>
                  )}
                  {order.status === 'RENTING' && (
                    <button type="button" onClick={() => setReturnOpen(true)} className="block w-full rounded-lg bg-emerald-600 py-2.5 text-center text-xs font-semibold text-white hover:bg-emerald-700">
                      Yêu cầu trả xe
                    </button>
                  )}
                  {['PENDING_PAYMENT', 'PAID'].includes(order.status) && (
                    <button type="button" onClick={() => setCancelOpen(true)} className="block w-full rounded-lg border border-red-200 py-2.5 text-center text-xs font-semibold text-red-600 hover:bg-red-50">
                      Yêu cầu hủy
                    </button>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-6">
                <h2 className="text-sm font-bold text-slate-900">Luôn sẵn sàng hỗ trợ</h2>
                <p className="mt-1 text-xs text-slate-600">Đội ngũ CARRENT AI hỗ trợ bạn 24/7 trong suốt hành trình.</p>
                <p className="mt-3 text-xs text-slate-600">
                  Hotline: <strong className="text-sm text-carent">1900 1234</strong>
                </p>
                <Link
                  to="/contact"
                  className="mt-3 block w-full rounded-lg border border-carent bg-white py-2 text-center text-xs font-semibold text-carent hover:bg-blue-50"
                >
                  Liên hệ hỗ trợ
                </Link>
              </section>
            </aside>
          </div>
        )}
      </div>

      {extendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Yêu cầu gia hạn thuê xe</h2>
            <div className="mt-4 space-y-4">
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Thời gian trả xe mới *</span><input type="datetime-local" value={newEndAt} onChange={(e) => setNewEndAt(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Ghi chú</span><textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-slate-200 p-3 text-sm" /></label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setExtendOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Quay lại</button>
              <button type="button" onClick={() => sendRequest('EXTEND')} className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">Gửi yêu cầu</button>
            </div>
          </div>
        </div>
      )}

      {returnOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Yêu cầu trả xe</h2>
            <p className="mt-1 text-xs text-slate-500">Thông báo cho nhân viên chuẩn bị kiểm tra xe và hoàn cọc.</p>
            <label className="mt-4 block"><span className="mb-1 block text-xs text-slate-500">Ghi chú địa điểm / thời gian trả xe</span><textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-slate-200 p-3 text-sm" /></label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setReturnOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Quay lại</button>
              <button type="button" onClick={() => sendRequest('RETURN')} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">Gửi yêu cầu trả xe</button>
            </div>
          </div>
        </div>
      )}

      {cancelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Yêu cầu hủy đơn</h2>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Lý do hủy *</span>
                <select value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option>Thay đổi kế hoạch di chuyển</option>
                  <option>Tìm được phương tiện khác</option>
                  <option>Lý do cá nhân</option>
                </select>
              </label>
              <label className="block"><span className="mb-1 block text-xs text-slate-500">Ghi chú thêm</span><textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-slate-200 p-3 text-sm" /></label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCancelOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">Quay lại</button>
              <button type="button" onClick={() => sendRequest('CANCEL')} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white">Gửi yêu cầu hủy</button>
            </div>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
