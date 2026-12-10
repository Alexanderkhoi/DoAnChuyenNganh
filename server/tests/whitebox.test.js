import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseVnDateTime, calculateRentalDays, calculateQuote } from '../src/services/pricing.js';
import { buildVnpayUrl, verifyVnpaySignature } from '../src/services/payments/vnpay.js';
import { evaluatePromoCode } from '../src/routes/promotions.js';
import { getSessionCookieOptions } from '../src/middleware/auth.js';
import { pool } from '../src/db.js';

describe('White-box: pricing.js', () => {
  test('parseVnDateTime parses YYYY-MM-DDTHH:mm as +07:00', () => {
    const parsed = parseVnDateTime('2026-12-11T12:00');
    assert.equal(parsed.toISOString(), '2026-12-11T05:00:00.000Z');
  });

  test('parseVnDateTime returns NaN for empty or invalid string', () => {
    assert.ok(Number.isNaN(parseVnDateTime('').getTime()));
    assert.ok(Number.isNaN(parseVnDateTime('not-a-date').getTime()));
  });

  test('calculateRentalDays boundary values', () => {
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-11T10:00'), null);
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-11T09:00'), null);
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-11T10:30'), null);
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-11T11:00'), 1);
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-12T10:00'), 1);
    assert.equal(calculateRentalDays('2026-12-11T10:00', '2026-12-12T11:00'), 2);
  });

  test('calculateQuote rejects < 1h duration and handles BRANCH vs DELIVERY', () => {
    const vehicle = { price_per_day: 900000, delivery_fee: 150000, deposit_amount: 3000000 };

    const shortQuote = calculateQuote({
      vehicle,
      startAt: '2026-12-11T10:00',
      endAt: '2026-12-11T10:45',
      pickupType: 'BRANCH',
    });
    assert.equal(shortQuote.error, 'Thời gian thuê xe tối thiểu là 1 giờ.');

    const branchQuote = calculateQuote({
      vehicle,
      startAt: '2026-12-11T10:00',
      endAt: '2026-12-13T10:00',
      pickupType: 'BRANCH',
    });
    assert.equal(branchQuote.days, 2);
    assert.equal(branchQuote.deliveryFee, 0);
    assert.equal(branchQuote.totalAmount, 1800000);
    assert.equal(branchQuote.depositAmount, 3000000);

    const deliveryQuote = calculateQuote({
      vehicle,
      startAt: '2026-12-11T10:00',
      endAt: '2026-12-13T10:00',
      pickupType: 'DELIVERY',
    });
    assert.equal(deliveryQuote.deliveryFee, 150000);
    assert.equal(deliveryQuote.totalAmount, 1950000);
  });
});

describe('White-box: vnpay.js', () => {
  test('buildVnpayUrl generates GMT+7 dates (15m diff) & validatable HMAC-SHA512 signature', () => {
    const prevTmn = process.env.VNPAY_TMN_CODE;
    const prevSecret = process.env.VNPAY_HASH_SECRET;
    process.env.VNPAY_TMN_CODE = 'TESTTMN01';
    process.env.VNPAY_HASH_SECRET = 'TESTSECRETKEY1234567890';

    try {
      const urlStr = buildVnpayUrl({
        txnRef: 'TXN123456',
        amount: 1900000,
        orderInfo: 'Thanh toan don hang CR001',
        ipAddr: '127.0.0.1',
      });
      const parsed = new URL(urlStr);
      const query = Object.fromEntries(parsed.searchParams.entries());

      assert.ok(query.vnp_SecureHash);
      assert.equal(query.vnp_Amount, '190000000');
      assert.equal(query.vnp_CreateDate.length, 14);
      assert.equal(query.vnp_ExpireDate.length, 14);

      const parseVnpTs = (s) =>
        Date.UTC(
          Number(s.slice(0, 4)),
          Number(s.slice(4, 6)) - 1,
          Number(s.slice(6, 8)),
          Number(s.slice(8, 10)),
          Number(s.slice(10, 12)),
          Number(s.slice(12, 14)),
        );
      const diffMinutes = (parseVnpTs(query.vnp_ExpireDate) - parseVnpTs(query.vnp_CreateDate)) / 60000;
      assert.equal(diffMinutes, 15);

      assert.equal(verifyVnpaySignature(query), true);
      assert.equal(verifyVnpaySignature({ ...query, vnp_Amount: '100' }), false);
      assert.equal(verifyVnpaySignature({ ...query, vnp_ResponseCode: '00' }), false);
    } finally {
      if (prevTmn === undefined) delete process.env.VNPAY_TMN_CODE;
      else process.env.VNPAY_TMN_CODE = prevTmn;
      if (prevSecret === undefined) delete process.env.VNPAY_HASH_SECRET;
      else process.env.VNPAY_HASH_SECRET = prevSecret;
    }
  });
});

describe('White-box: promotions.js (evaluatePromoCode)', () => {
  test('handles empty, missing, inactive, expired, min_booking_value, capped & uncapped discounts', async (t) => {
    const emptyRes = await evaluatePromoCode('   ', 1000000);
    assert.deepEqual(emptyRes, { discount: 0, promo: null });

    let mockRows = [];
    t.mock.method(pool, 'query', async () => ({ rows: mockRows }));

    const notFound = await evaluatePromoCode('NOPE', 1000000);
    assert.equal(notFound.error, 'Mã khuyến mãi không tồn tại.');

    mockRows = [{ promo_code: 'OFF10', is_active: false }];
    const inactive = await evaluatePromoCode('OFF10', 1000000);
    assert.equal(inactive.error, 'Mã khuyến mãi đã ngừng áp dụng.');

    mockRows = [{ promo_code: 'OLD', is_active: true, end_date: '2020-01-01T00:00:00.000Z' }];
    const expired = await evaluatePromoCode('OLD', 1000000);
    assert.equal(expired.error, 'Mã khuyến mãi đã hết hạn.');

    mockRows = [{ promo_code: 'MIN1M', is_active: true, end_date: null, min_booking_value: 1000000 }];
    const belowMin = await evaluatePromoCode('MIN1M', 800000);
    assert.ok(belowMin.error.includes('Đơn tối thiểu'));

    mockRows = [
      {
        promo_code: 'CAP200K',
        is_active: true,
        end_date: '2099-01-01T00:00:00.000Z',
        min_booking_value: 500000,
        discount_percent: 20,
        max_discount_amount: 200000,
      },
    ];
    const capped = await evaluatePromoCode('cap200k', 2000000);
    assert.equal(capped.discount, 200000);

    mockRows = [
      {
        promo_code: 'NOCAP10',
        is_active: true,
        end_date: null,
        min_booking_value: 0,
        discount_percent: 10,
        max_discount_amount: 0,
      },
    ];
    const uncapped = await evaluatePromoCode('NOCAP10', 1500000);
    assert.equal(uncapped.discount, 150000);
  });
});

describe('White-box: auth.js (getSessionCookieOptions)', () => {
  test('enforces secure=true when COOKIE_SAMESITE=none and honors COOKIE_SECURE=false in production', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSameSite = process.env.COOKIE_SAMESITE;
    const prevSecure = process.env.COOKIE_SECURE;

    try {
      process.env.NODE_ENV = 'production';
      process.env.COOKIE_SAMESITE = 'none';
      process.env.COOKIE_SECURE = 'false';
      const crossSite = getSessionCookieOptions(3600000);
      assert.equal(crossSite.sameSite, 'none');
      assert.equal(crossSite.secure, true);
      assert.equal(crossSite.httpOnly, true);
      assert.equal(crossSite.maxAge, 3600000);

      process.env.COOKIE_SAMESITE = 'lax';
      process.env.COOKIE_SECURE = 'false';
      const dockerHttp = getSessionCookieOptions();
      assert.equal(dockerHttp.sameSite, 'lax');
      assert.equal(dockerHttp.secure, false);
      assert.equal('maxAge' in dockerHttp, false);

      delete process.env.COOKIE_SECURE;
      const prodHttps = getSessionCookieOptions();
      assert.equal(prodHttps.sameSite, 'lax');
      assert.equal(prodHttps.secure, true);
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
      if (prevSameSite === undefined) delete process.env.COOKIE_SAMESITE;
      else process.env.COOKIE_SAMESITE = prevSameSite;
      if (prevSecure === undefined) delete process.env.COOKIE_SECURE;
      else process.env.COOKIE_SECURE = prevSecure;
    }
  });
});
