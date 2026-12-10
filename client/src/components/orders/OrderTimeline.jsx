import { formatDateTime, formatVnd } from '../../lib/api.js';

function getTimelineState(status) {
  switch (status) {
    case 'COMPLETED':
      return { completedUpTo: 5, activeStep: 5, badgeText: '5/5 hoàn thành', cancelled: false };
    case 'RENTING':
    case 'RETURN_REQUESTED':
      return {
        completedUpTo: 3,
        activeStep: 4,
        badgeText: status === 'RETURN_REQUESTED' ? '4/5 đang thuê · chờ trả xe' : '4/5 đang thuê',
        cancelled: false,
      };
    case 'PAID':
      return { completedUpTo: 2, activeStep: 3, badgeText: '3/5 chờ nhận xe', cancelled: false };
    case 'CANCELLED':
    case 'EXPIRED':
      return { completedUpTo: 1, activeStep: 0, badgeText: 'Đã hủy', cancelled: true };
    case 'PENDING_PAYMENT':
    default:
      return { completedUpTo: 1, activeStep: 2, badgeText: '1/5 chờ thanh toán', cancelled: false };
  }
}

export default function OrderTimeline({ order, payments = [] }) {
  if (!order) return null;

  const { completedUpTo, activeStep, badgeText, cancelled } = getTimelineState(order.status);
  const isPaid = ['PAID', 'RENTING', 'RETURN_REQUESTED', 'COMPLETED'].includes(order.status);
  const successPayment = (payments || []).find((p) => p.status === 'SUCCESS') || (payments || [])[0];
  const paymentProvider = successPayment?.provider || 'cổng thanh toán';

  const steps = [
    {
      num: 1,
      title: 'Đơn đã tạo',
      desc: 'Đã ghi nhận thông tin thuê xe của bạn.',
      time: formatDateTime(order.created_at),
    },
    {
      num: 2,
      title: 'Đặt cọc giữ xe',
      desc: isPaid
        ? `Đã thanh toán ${formatVnd(order.total_amount)} qua ${paymentProvider}.`
        : 'Chờ thanh toán để xác nhận giữ xe.',
      time: successPayment?.paid_at ? formatDateTime(successPayment.paid_at) : '',
    },
    {
      num: 3,
      title: 'Chờ nhận xe',
      desc: 'Hoàn tất eKYC và kiểm tra hiện trạng xe khi bàn giao.',
      time: `Dự kiến · ${formatDateTime(order.start_at)}`,
    },
    {
      num: 4,
      title: 'Đang thuê',
      desc:
        order.status === 'RETURN_REQUESTED'
          ? 'Khách đã gửi yêu cầu trả xe, đang chờ nhân viên nghiệm thu và đối soát.'
          : 'Bắt đầu hành trình sau khi ký biên bản bàn giao xe.',
      time: formatDateTime(order.start_at),
    },
    {
      num: 5,
      title: 'Hoàn thành',
      desc: 'Trả xe, đối soát phụ phí (nếu có) và hoàn trả tiền cọc.',
      time: formatDateTime(order.end_at),
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Tiến trình đơn thuê</h2>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
            cancelled
              ? 'bg-red-50 text-red-700'
              : order.status === 'COMPLETED'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-blue-50 text-carent'
          }`}
        >
          {badgeText}
        </span>
      </div>

      <div className="mt-5">
        {steps.map((step, index) => {
          const isCompleted = step.num <= completedUpTo;
          const isActive = !cancelled && step.num === activeStep;
          const isLast = index === steps.length - 1;

          return (
            <div key={step.num} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-3.5 top-7 h-[calc(100%-1.5rem)] w-0.5 ${
                    step.num < completedUpTo ? 'bg-carent' : 'bg-slate-200'
                  }`}
                />
              )}

              <div className="relative z-10 shrink-0">
                {isCompleted ? (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-carent text-xs font-bold text-white">
                    ✓
                  </span>
                ) : isActive ? (
                  <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-carent bg-blue-50 text-xs font-bold text-carent">
                    {step.num}
                  </span>
                ) : (
                  <span className="grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-400">
                    {step.num}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className={`text-xs font-bold ${isCompleted || isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                    {step.title}
                  </p>
                  {step.time && <span className="text-[11px] text-slate-400">{step.time}</span>}
                </div>
                <p className={`mt-1 text-xs leading-5 ${isCompleted || isActive ? 'text-slate-600' : 'text-slate-400'}`}>
                  {step.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
