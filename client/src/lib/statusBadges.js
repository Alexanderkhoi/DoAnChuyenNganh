export const ORDER_STATUS_MAP = {
  PAID: { label: 'Đã thanh toán', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  COMPLETED: { label: 'Hoàn thành', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  RENTING: { label: 'Đang thuê', className: 'border-blue-200 bg-blue-50 text-carent' },
  RETURN_REQUESTED: { label: 'Yêu cầu trả xe', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  CANCELLED: { label: 'Đã hủy', className: 'border-red-200 bg-red-50 text-red-700' },
  EXPIRED: { label: 'Hết hạn', className: 'border-red-200 bg-red-50 text-red-700' },
  FAILED: { label: 'Thanh toán thất bại', className: 'border-red-200 bg-red-50 text-red-700' },
};

export const EKYC_STATUS_MAP = {
  APPROVED: { label: 'eKYC đã xác thực', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  REJECTED: { label: 'eKYC bị từ chối', className: 'border-red-200 bg-red-50 text-red-700' },
  PENDING: { label: 'eKYC chờ duyệt', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  DRAFT: { label: 'eKYC chưa hoàn tất', className: 'border-slate-200 bg-slate-100 text-slate-600' },
  NONE: { label: 'Chưa xác thực eKYC', className: 'border-amber-200 bg-amber-50 text-amber-800' },
};

export const TX_STATUS_MAP = {
  SUCCESS: { label: 'Thành công', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  FAILED: { label: 'Thất bại', className: 'border-red-200 bg-red-50 text-red-700' },
  CANCELLED: { label: 'Đã hủy', className: 'border-red-200 bg-red-50 text-red-700' },
  PENDING: { label: 'Đang xử lý', className: 'border-amber-200 bg-amber-50 text-amber-800' },
};

export function getOrderStatusBadge(status) {
  return ORDER_STATUS_MAP[status] || {
    label: status || '—',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  };
}

export function getEkycStatusBadge(status) {
  return EKYC_STATUS_MAP[status] || EKYC_STATUS_MAP.NONE;
}

export function getTxStatusBadge(status) {
  return TX_STATUS_MAP[status] || {
    label: status || '—',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  };
}
