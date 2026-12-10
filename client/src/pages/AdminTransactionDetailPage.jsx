import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { getAdminPaymentDetail, refundAdminPayment } from '../lib/adminApi.js';
import { formatDateTime, formatVnd } from '../lib/api.js';
import { getTxStatusBadge } from '../lib/statusBadges.js';

export default function AdminTransactionDetailPage() {
  const { id } = useParams();
  const [tx, setTx] = useState(null);
  const [reconcileNote, setReconcileNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  function load() {
    getAdminPaymentDetail(id)
      .then((res) => {
        setTx(res.transaction);
        const saved = localStorage.getItem(`carrent_tx_note_${id}`);
        if (saved !== null) setReconcileNote(saved);
      })
      .catch(() => {});
  }

  useEffect(() => {
    load();
  }, [id]);

  async function handleRefund() {
    if (!tx) return;
    await refundAdminPayment(tx.id, tx.amount);
    load();
  }

  function handleSaveNote(e) {
    e.preventDefault();
    localStorage.setItem(`carrent_tx_note_${id}`, reconcileNote);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2500);
  }

  const gatewayPayload = tx?.gateway_response || {};
  const statusHistory = [
    { label: 'Khởi tạo yêu cầu thanh toán', time: tx?.created_at, active: true },
    {
      label:
        tx?.status === 'SUCCESS'
          ? 'Cổng thanh toán xác nhận thành công'
          : tx?.status === 'FAILED'
            ? 'Giao dịch thất bại'
            : tx?.status === 'REFUNDED'
              ? 'Đã hoàn tiền cho khách hàng'
              : 'Đang chờ xác nhận từ cổng thanh toán',
      time: tx?.paid_at || tx?.updated_at || tx?.created_at,
      active: tx?.status !== 'PENDING',
    },
  ];

  return (
    <AdminLayout breadcrumb="Giao dịch thanh toán / Chi tiết giao dịch">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/transactions" className="text-xs font-semibold text-carent hover:underline">
            Quay lại danh sách giao dịch
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Chi tiết giao dịch</h1>
          <p className="mt-1 text-xs text-slate-500">Mã giao dịch: {tx?.txn_ref || '—'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Xuất biên nhận
          </button>
          {tx?.status === 'SUCCESS' && (
            <button
              type="button"
              onClick={handleRefund}
              className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              Hoàn tiền giao dịch
            </button>
          )}
        </div>
      </div>

      {tx && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Thông tin giao dịch</h2>
              <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-slate-400">Mã giao dịch</p>
                  <p className="mt-1 font-semibold">{tx.txn_ref}</p>
                </div>
                <div>
                  <p className="text-slate-400">Mã đơn liên quan</p>
                  <p className="mt-1 font-semibold">{tx.order_code}</p>
                </div>
                <div>
                  <p className="text-slate-400">Cổng thanh toán</p>
                  <p className="mt-1 font-semibold">{tx.provider}</p>
                </div>
                <div>
                  <p className="text-slate-400">Trạng thái</p>
                  <span className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getTxStatusBadge(tx.status).className}`}>
                    {getTxStatusBadge(tx.status).label}
                  </span>
                </div>
                <div>
                  <p className="text-slate-400">Số tiền</p>
                  <p className="mt-1 font-bold text-carent">{formatVnd(tx.amount)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Thời gian thanh toán</p>
                  <p className="mt-1 font-semibold">{formatDateTime(tx.paid_at || tx.created_at)}</p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Phản hồi từ cổng thanh toán</h2>
              <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-slate-400">vnp_TxnRef</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{gatewayPayload.vnp_TxnRef || tx.txn_ref || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-400">vnp_ResponseCode</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">
                    {gatewayPayload.vnp_ResponseCode || (tx.status === 'SUCCESS' ? '00' : tx.status === 'FAILED' ? '24' : '—')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">vnp_TransactionNo</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{gatewayPayload.vnp_TransactionNo || tx.provider_txn_id || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-400">vnp_BankCode</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{gatewayPayload.vnp_BankCode || tx.provider || '—'}</p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Ghi chú đối soát</h2>
              <form onSubmit={handleSaveNote} className="mt-3 space-y-3">
                <textarea
                  rows="3"
                  value={reconcileNote}
                  onChange={(e) => setReconcileNote(e.target.value)}
                  placeholder="Nhập ghi chú đối soát kế toán hoặc mã sao kê ngân hàng..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-carent"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-700">{noteSaved ? 'Đã lưu ghi chú đối soát.' : ''}</span>
                  <button type="submit" className="rounded-lg bg-carent px-4 py-2 text-xs font-semibold text-white">
                    Lưu ghi chú
                  </button>
                </div>
              </form>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
              <h2 className="text-sm font-bold text-slate-900">Đơn thuê liên quan</h2>
              <p>
                <span className="text-slate-400">Khách hàng:</span> {tx.customer_name}
              </p>
              <p>
                <span className="text-slate-400">Xe thuê:</span> {tx.vehicle_name}
              </p>
              <p>
                <span className="text-slate-400">Biển số:</span> {tx.license_plate}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Lịch sử trạng thái</h2>
              <div className="mt-4 space-y-3">
                {statusHistory.map((item) => (
                  <div key={item.label} className="border-l-2 border-carent pl-3 text-xs">
                    <p className="font-semibold text-slate-800">{item.label}</p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(item.time)}</p>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}
    </AdminLayout>
  );
}
