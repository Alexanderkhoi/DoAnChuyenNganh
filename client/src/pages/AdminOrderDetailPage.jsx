import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import OrderTimeline from '../components/orders/OrderTimeline.jsx';
import { getBookingDetail } from '../lib/bookingApi.js';
import { handleBookingRequest, handoverBooking, returnBooking } from '../lib/adminApi.js';
import { formatDateTime, formatVnd, resolveAssetUrl } from '../lib/api.js';
import { getOrderStatusBadge } from '../lib/statusBadges.js';

const STATUS_ALERTS = {
  PENDING_PAYMENT: {
    title: 'Đơn đang chờ thanh toán',
    desc: 'Khách hàng chưa hoàn tất thanh toán đặt cọc/thuê xe.',
    cls: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  PAID: {
    title: 'Đã thanh toán — Sẵn sàng bàn giao xe',
    desc: 'Vui lòng kiểm tra giấy tờ gốc và lập biên bản bàn giao khi khách đến nhận xe.',
    cls: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  RENTING: {
    title: 'Xe đang trong thời gian cho thuê',
    desc: 'Theo dõi thời hạn trả xe và các yêu cầu gia hạn phát sinh từ khách hàng.',
    cls: 'border-slate-200 bg-slate-100 text-slate-800',
  },
  RETURN_REQUESTED: {
    title: 'Khách hàng đã gửi yêu cầu trả xe',
    desc: 'Khách hàng đã gửi yêu cầu trả xe. Xe hiện vẫn ở trạng thái Đang cho thuê cho đến khi bạn nghiệm thu và bấm Xác nhận trả xe.',
    cls: 'border-violet-200 bg-violet-50 text-violet-800',
  },
  COMPLETED: {
    title: 'Đơn thuê đã hoàn thành',
    desc: 'Xe đã được bàn giao lại và hoàn tất quyết toán tiền cọc.',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  CANCELLED: {
    title: 'Đơn thuê đã bị hủy',
    desc: 'Đơn này không còn hiệu lực vận hành.',
    cls: 'border-red-200 bg-red-50 text-red-700',
  },
};

const INITIAL_CHECKS = {
  noNewDamage: true,
  matchedHandover: true,
  fullAccessories: true,
  customerAgreed: true,
};

export default function AdminOrderDetailPage({ mode }) {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [handoverForm, setHandoverForm] = useState({ odo: '', fuel: '100%', notes: '' });
  const [returnForm, setReturnForm] = useState({
    odo: '',
    fuel: '100%',
    cleanliness: 'Sạch sẽ',
    postReturnVehicleStatus: 'AVAILABLE',
    overtimeFee: '0',
    cleaningFee: '0',
    damageFee: '0',
    notes: '',
  });
  const [returnChecks, setReturnChecks] = useState(INITIAL_CHECKS);
  const [error, setError] = useState('');
  const backPath = mode === 'staff' ? '/staff/orders' : '/admin/orders';

  function load() {
    getBookingDetail(id)
      .then((res) => {
        setData(res);
        const action = searchParams.get('action');
        if (action === 'handover' && res?.order?.status === 'PAID') {
          setHandoverOpen(true);
        } else if (action === 'return' && ['RENTING', 'RETURN_REQUESTED'].includes(res?.order?.status)) {
          setReturnOpen(true);
        }
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function submitHandover(e) {
    e.preventDefault();
    setError('');
    try {
      await handoverBooking(id, handoverForm);
      setHandoverOpen(false);
      if (searchParams.get('action')) setSearchParams({});
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalExtraFee =
    Number(returnForm.overtimeFee || 0) +
    Number(returnForm.cleaningFee || 0) +
    Number(returnForm.damageFee || 0);

  async function submitReturn(e) {
    e.preventDefault();
    setError('');
    try {
      await returnBooking(id, {
        odo: returnForm.odo,
        fuel: returnForm.fuel,
        cleanliness: returnForm.cleanliness,
        postReturnVehicleStatus: returnForm.postReturnVehicleStatus,
        extraFeeTotal: String(totalExtraFee),
        notes: returnForm.notes,
        checklist: returnChecks,
      });
      setReturnOpen(false);
      if (searchParams.get('action')) setSearchParams({});
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function processRequest(reqId, approve) {
    await handleBookingRequest(reqId, { approve });
    load();
  }

  const order = data?.order;
  const statusAlert = order ? STATUS_ALERTS[order.status] : null;
  const depositAmount = Number(order?.deposit_amount || 0);
  const refundToCustomer = Math.max(0, depositAmount - totalExtraFee);

  return (
    <AdminLayout breadcrumb="Quản lý đơn thuê / Chi tiết đơn thuê" mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to={backPath} className="text-xs font-semibold text-carent hover:underline">
            Quay lại danh sách đơn thuê
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Chi tiết đơn thuê</h1>
          <p className="mt-1 text-xs text-slate-500">
            Mã đơn: {order?.code || '—'} · Tạo lúc: {formatDateTime(order?.created_at)}
          </p>
        </div>
        {order && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              In hợp đồng
            </button>
            {order.status === 'PAID' && (
              <button
                type="button"
                onClick={() => setHandoverOpen(true)}
                className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white"
              >
                Xác nhận bàn giao xe
              </button>
            )}
            {['RENTING', 'RETURN_REQUESTED'].includes(order.status) && (
              <button
                type="button"
                onClick={() => setReturnOpen(true)}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Xác nhận trả xe
              </button>
            )}
          </div>
        )}
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      {statusAlert && (
        <div className={`mt-5 rounded-2xl border p-4 text-xs ${statusAlert.cls}`}>
          <p className="font-bold">{statusAlert.title}</p>
          <p className="mt-0.5 opacity-90">{statusAlert.desc}</p>
        </div>
      )}

      {order && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Xe đã đặt</h2>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                {order.vehicle_image && (
                  <img src={resolveAssetUrl(order.vehicle_image)} alt={order.vehicle_name} className="h-20 w-32 rounded-xl object-cover" />
                )}
                <div>
                  <h3 className="text-base font-bold text-slate-900">{order.vehicle_name}</h3>
                  <p className="mt-1 text-xs text-slate-500">Biển số: {order.license_plate || '—'}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Trạng thái đơn:{' '}
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getOrderStatusBadge(order.status).className}`}>
                      {getOrderStatusBadge(order.status).label}
                    </span>
                  </p>
                </div>
              </div>
            </section>

            <div className="grid gap-6 sm:grid-cols-2">
              <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
                <h2 className="text-sm font-bold text-slate-900">Khách hàng</h2>
                <p>
                  <span className="text-slate-400">Họ tên:</span> {order.customer_name}
                </p>
                <p>
                  <span className="text-slate-400">Điện thoại:</span> {order.customer_phone}
                </p>
                <p>
                  <span className="text-slate-400">Email:</span> {order.customer_email}
                </p>
              </section>
              <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
                <h2 className="text-sm font-bold text-slate-900">Lịch thuê xe</h2>
                <p>
                  <span className="text-slate-400">Nhận xe:</span> {formatDateTime(order.start_at)}
                </p>
                <p>
                  <span className="text-slate-400">Trả xe:</span> {formatDateTime(order.end_at)}
                </p>
                <p>
                  <span className="text-slate-400">Địa điểm:</span> {order.pickup_address}
                </p>
              </section>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-xs">
              <h2 className="text-sm font-bold text-slate-900">Ghi chú đơn thuê</h2>
              <p className="mt-2 rounded-xl bg-slate-50 p-3 text-slate-600">
                {order.note || order.notes || 'Không có ghi chú từ khách hàng.'}
              </p>
            </section>

            <OrderTimeline order={order} payments={data.payments} />

            {(data.requests || []).length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-900">Yêu cầu từ khách hàng</h2>
                <div className="mt-4 space-y-3">
                  {data.requests.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs">
                      <div>
                        <p className="font-bold text-slate-800">
                          {r.type} · {r.status}
                        </p>
                        <p className="text-slate-500">
                          {r.reason} {r.note}
                        </p>
                        {r.new_end_at && (
                          <p className="text-slate-500">
                            Gia hạn tới: {formatDateTime(r.new_end_at)} (+{formatVnd(r.extra_amount)})
                          </p>
                        )}
                      </div>
                      {r.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button type="button" onClick={() => processRequest(r.id, true)} className="rounded bg-emerald-600 px-3 py-1.5 font-semibold text-white">
                            Duyệt
                          </button>
                          <button type="button" onClick={() => processRequest(r.id, false)} className="rounded border border-red-200 px-3 py-1.5 font-semibold text-red-600">
                            Từ chối
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Thông tin thanh toán</h2>
              <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Tiền thuê ({order.days} ngày)</span>
                  <span>{formatVnd(order.rental_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Phí giao nhận</span>
                  <span>{formatVnd(order.delivery_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cọc đảm bảo</span>
                  <span>{formatVnd(order.deposit_amount)}</span>
                </div>
              </div>
              <div className="flex items-baseline justify-between py-4">
                <span className="text-sm font-bold text-slate-900">Tổng tiền đơn</span>
                <span className="text-lg font-extrabold text-carent">{formatVnd(order.total_amount)}</span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Tiến trình đơn thuê</h2>
              <div className="mt-4 space-y-3">
                {(data.events || []).map((ev) => (
                  <div key={ev.id} className="border-l-2 border-carent pl-3 text-xs">
                    <p className="font-semibold text-slate-800">{ev.to_status}</p>
                    <p className="text-[11px] text-slate-400">
                      {ev.note} · {formatDateTime(ev.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}

      {handoverOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={submitHandover} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Biên bản bàn giao xe</h2>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Số ODO hiện tại (km)</span>
              <input
                type="number"
                required
                value={handoverForm.odo}
                onChange={(e) => setHandoverForm({ ...handoverForm, odo: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Mức nhiên liệu</span>
              <input
                value={handoverForm.fuel}
                onChange={(e) => setHandoverForm({ ...handoverForm, fuel: e.target.value })}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Ghi chú tình trạng xe</span>
              <textarea
                rows="2"
                value={handoverForm.notes}
                onChange={(e) => setHandoverForm({ ...handoverForm, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-3 text-sm"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setHandoverOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
                Xác nhận bàn giao
              </button>
            </div>
          </form>
        </div>
      )}

      {returnOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={submitReturn} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Xác nhận trả xe &amp; hoàn cọc</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Số km khi trả *</span>
                <input
                  type="number"
                  required
                  value={returnForm.odo}
                  onChange={(e) => setReturnForm({ ...returnForm, odo: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Nhiên liệu</span>
                <input
                  value={returnForm.fuel}
                  onChange={(e) => setReturnForm({ ...returnForm, fuel: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-500">Tình trạng vệ sinh</span>
                <select
                  value={returnForm.cleanliness}
                  onChange={(e) => setReturnForm({ ...returnForm, cleanliness: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="Sạch sẽ">Sạch sẽ</option>
                  <option value="Bẩn nhẹ">Bẩn nhẹ</option>
                  <option value="Cần vệ sinh chuyên sâu">Cần vệ sinh chuyên sâu</option>
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-800">Kiểm tra khi nhận lại xe</p>
              <div className="mt-2.5 grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={returnChecks.noNewDamage}
                    onChange={(e) => setReturnChecks({ ...returnChecks, noNewDamage: e.target.checked })}
                  />
                  <span>Không có hư hỏng mới</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={returnChecks.matchedHandover}
                    onChange={(e) => setReturnChecks({ ...returnChecks, matchedHandover: e.target.checked })}
                  />
                  <span>Đối chiếu biên bản bàn giao</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={returnChecks.fullAccessories}
                    onChange={(e) => setReturnChecks({ ...returnChecks, fullAccessories: e.target.checked })}
                  />
                  <span>Đủ phụ kiện &amp; giấy tờ</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={returnChecks.customerAgreed}
                    onChange={(e) => setReturnChecks({ ...returnChecks, customerAgreed: e.target.checked })}
                  />
                  <span>Khách đồng ý phí phát sinh</span>
                </label>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold text-slate-800">Chi phí phát sinh (VND)</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-500">Phí quá giờ / quá km</span>
                  <input
                    type="number"
                    min="0"
                    value={returnForm.overtimeFee}
                    onChange={(e) => setReturnForm({ ...returnForm, overtimeFee: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-500">Phí vệ sinh</span>
                  <input
                    type="number"
                    min="0"
                    value={returnForm.cleaningFee}
                    onChange={(e) => setReturnForm({ ...returnForm, cleaningFee: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-500">Phí hư hỏng / khác</span>
                  <input
                    type="number"
                    min="0"
                    value={returnForm.damageFee}
                    onChange={(e) => setReturnForm({ ...returnForm, damageFee: e.target.value })}
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  />
                </label>
              </div>
              <div className="space-y-1 border-t border-slate-100 pt-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Tiền cọc đảm bảo</span>
                  <span>{formatVnd(depositAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tổng chi phí phát sinh</span>
                  <span className="font-semibold text-red-600">-{formatVnd(totalExtraFee)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-emerald-700">
                  <span>Hoàn cọc cho khách</span>
                  <span>{formatVnd(refundToCustomer)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-800">Trạng thái xe sau khi nghiệm thu *</p>
              <div className="mt-2.5 space-y-2 text-xs text-slate-700">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
                  <input
                    type="radio"
                    name="postReturnVehicleStatus"
                    value="AVAILABLE"
                    checked={returnForm.postReturnVehicleStatus === 'AVAILABLE'}
                    onChange={(e) => setReturnForm({ ...returnForm, postReturnVehicleStatus: e.target.value })}
                  />
                  <span>Sẵn sàng cho thuê ngay (Xe bình thường, mở lại lịch)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
                  <input
                    type="radio"
                    name="postReturnVehicleStatus"
                    value="MAINTENANCE"
                    checked={returnForm.postReturnVehicleStatus === 'MAINTENANCE'}
                    onChange={(e) => setReturnForm({ ...returnForm, postReturnVehicleStatus: e.target.value })}
                  />
                  <span>Chuyển sang Bảo trì / Vệ sinh (Chưa mở cho thuê ngay)</span>
                </label>
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Ghi chú trả xe</span>
              <textarea
                rows="2"
                value={returnForm.notes}
                onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-3 text-sm"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReturnOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
                Xác nhận trả xe
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
