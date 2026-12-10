export function calculateRentalDays(startAt, endAt) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return null;
  }
  const diffHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  return Math.max(1, Math.ceil(diffHours / 24));
}

export function calculateQuote({ vehicle, startAt, endAt, pickupType = 'BRANCH' }) {
  const days = calculateRentalDays(startAt, endAt);
  if (!days) return { error: 'Thời gian trả xe phải sau thời gian nhận xe.' };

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
