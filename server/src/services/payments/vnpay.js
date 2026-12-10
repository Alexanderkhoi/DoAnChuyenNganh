import { createHmac } from 'node:crypto';

export function isVnpayConfigured() {
  return Boolean(process.env.VNPAY_TMN_CODE && process.env.VNPAY_HASH_SECRET);
}

function formatVnpDate(date = new Date()) {
  // VNPay requires Vietnam time (GMT+7) regardless of server/container timezone (Docker defaults to UTC)
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${vnTime.getUTCFullYear()}${pad(vnTime.getUTCMonth() + 1)}${pad(vnTime.getUTCDate())}${pad(vnTime.getUTCHours())}${pad(vnTime.getUTCMinutes())}${pad(vnTime.getUTCSeconds())}`;
}

function sortObject(obj) {
  const sorted = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = encodeURIComponent(obj[key]).replace(/%20/g, '+');
  }
  return sorted;
}

export function buildVnpayUrl({ txnRef, amount, orderInfo, ipAddr = '127.0.0.1' }) {
  const vnpUrl = process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
  const returnUrl = process.env.VNPAY_RETURN_URL || 'http://localhost:4000/api/payments/vnpay/return';
  const createDate = formatVnpDate(new Date());
  const expireDate = formatVnpDate(new Date(Date.now() + 15 * 60 * 1000));

  const params = sortObject({
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: process.env.VNPAY_TMN_CODE,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: String(Math.round(amount * 100)),
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  });

  const signData = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  const secureHash = createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');

  return `${vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`;
}

export function verifyVnpaySignature(query) {
  if (!isVnpayConfigured()) return false;
  const copy = { ...query };
  const secureHash = copy.vnp_SecureHash;
  delete copy.vnp_SecureHash;
  delete copy.vnp_SecureHashType;

  const sorted = sortObject(copy);
  const signData = Object.entries(sorted)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  const expected = createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');
  return String(secureHash || '').toLowerCase() === expected.toLowerCase();
}
