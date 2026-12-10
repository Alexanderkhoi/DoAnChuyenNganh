export function parseVnDateTime(raw) {
  if (!raw) return new Date(NaN);
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    return new Date(`${s}+07:00`);
  }
  return new Date(s);
}

export function calculateRentalDays(startAt, endAt) {
  const start = parseVnDateTime(startAt);
  const end = parseVnDateTime(endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return null;
  }
  const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (diffHours < 1) return null;
  return Math.max(1, Math.ceil(diffHours / 24));
}

export function calculateQuote({ vehicle, startAt, endAt, pickupType = 'BRANCH' }) {
  const start = parseVnDateTime(startAt);
  const end = parseVnDateTime(endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return { error: 'Thời gian trả xe phải sau thời gian nhận xe.' };
  }
  const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (diffHours < 1) {
    return { error: 'Thời gian thuê xe tối thiểu là 1 giờ.' };
  }
  const days = Math.max(1, Math.ceil(diffHours / 24));

  const pricePerDay = Number(vehicle.price_per_day || 0);
  const rentalAmount = days * pricePerDay;
  const deliveryFee = pickupType === 'DELIVERY' ? Number(vehicle.delivery_fee || 0) : 0;
  const discount = 0;
  const totalAmount = Math.max(0, rentalAmount + deliveryFee - discount);
  const depositAmount = Number(vehicle.deposit_amount || 0);

  return {
    days,
    pricePerDay,
    rentalAmount,
    deliveryFee,
    discount,
    totalAmount,
    depositAmount,
  };
}
