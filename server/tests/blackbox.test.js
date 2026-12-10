import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:8080';

async function request(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (cookie) reqHeaders.Cookie = cookie;
  let reqBody = body;
  if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
    reqHeaders['Content-Type'] = 'application/json';
    reqBody = JSON.stringify(body);
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: reqBody,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const cookieHeader = setCookie.map((c) => c.split(';')[0]).join('; ');
  return { status: res.status, data, cookieHeader };
}

test('1. Health & Content endpoints', async (t) => {
  await t.test('GET /api/health returns 200 and connected database', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data?.ok, true);
    assert.equal(res.data?.database, 'connected');
  });

  await t.test('GET /api/content/contact, policies, faqs return 200', async () => {
    const [contact, policies, faqs] = await Promise.all([
      request('/api/content/contact'),
      request('/api/content/policies'),
      request('/api/content/faqs'),
    ]);
    assert.equal(contact.status, 200);
    assert.equal(policies.status, 200);
    assert.equal(faqs.status, 200);
  });
});

test('2. Auth & RBAC (Positive & Negative)', async (t) => {
  let customerCookie = '';
  let adminCookie = '';

  await t.test('POST /api/auth/login with wrong password returns 401', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'khachhang@carrentai.vn', password: 'WrongPassword123!' },
    });
    assert.equal(res.status, 401);
  });

  await t.test('POST /api/auth/login as customer returns 200 and sets session cookie', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'khachhang@carrentai.vn', password: 'Customer@123' },
    });
    assert.equal(res.status, 200);
    assert.ok(res.cookieHeader.length > 0, 'Expected session cookie to be set');
    customerCookie = res.cookieHeader;
  });

  await t.test('GET /api/bookings/me without cookie returns 401', async () => {
    const res = await request('/api/bookings/me');
    assert.equal(res.status, 401);
  });

  await t.test('Customer accessing GET /api/admin/users returns 403', async () => {
    const res = await request('/api/admin/users', { cookie: customerCookie });
    assert.equal(res.status, 403);
  });

  await t.test('Admin login and accessing GET /api/admin/users returns 200', async () => {
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@carrentai.vn', password: 'Admin@123' },
    });
    assert.equal(login.status, 200);
    assert.ok(login.cookieHeader.length > 0, 'Expected admin session cookie');
    adminCookie = login.cookieHeader;

    const users = await request('/api/admin/users', { cookie: adminCookie });
    assert.equal(users.status, 200);
    assert.ok(Array.isArray(users.data?.users));
  });
});

test('3. Car Search, Region & Availability', async (t) => {
  await t.test('GET /api/cars?limit=50 returns 200 and all vehicles in Da Nang or Quang Nam', async () => {
    const res = await request('/api/cars?limit=50');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.data?.cars));
    assert.ok(res.data.cars.length > 0, 'Expected at least 1 car');
    for (const car of res.data.cars) {
      const loc = String(car.location || '');
      assert.ok(
        loc.includes('Đà Nẵng') || loc.includes('Quảng Nam'),
        `Unexpected location outside Da Nang / Quang Nam: "${loc}" (car id=${car.id})`,
      );
    }
  });

  await t.test('GET /api/cars/1/availability with invalid dates (from >= to) returns 400', async () => {
    const from = '2026-12-20T10:00';
    const to = '2026-12-19T10:00';
    const res = await request(`/api/cars/1/availability?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    assert.equal(res.status, 400);
  });

  await t.test('GET /api/cars/1/availability with valid future dates returns 200', async () => {
    const start = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000);
    const res = await request(
      `/api/cars/1/availability?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`,
    );
    assert.equal(res.status, 200);
    assert.equal(typeof res.data?.available, 'boolean');
  });
});

test('4. Booking, Promotions, Payment, eKYC, Chatbot (Positive & Negative)', async (t) => {
  const login = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@carrentai.vn', password: 'Admin@123' },
  });
  assert.equal(login.status, 200);
  const authCookie = login.cookieHeader;

  await t.test('POST /api/bookings/quote (< 1h) returns 400; (>= 1h) returns 200', async () => {
    const start = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const tooShortEnd = new Date(start.getTime() + 30 * 60 * 1000);
    const validEnd = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    const badRes = await request('/api/bookings/quote', {
      method: 'POST',
      body: { vehicleId: 1, startAt: start.toISOString(), endAt: tooShortEnd.toISOString(), pickupType: 'BRANCH' },
    });
    assert.equal(badRes.status, 400);

    const okRes = await request('/api/bookings/quote', {
      method: 'POST',
      body: { vehicleId: 1, startAt: start.toISOString(), endAt: validEnd.toISOString(), pickupType: 'BRANCH' },
    });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.data?.quote?.totalAmount > 0);
  });

  await t.test('POST /api/bookings in the past returns 400; missing receiverName returns 400', async () => {
    const pastStart = '2020-01-01T08:00:00.000Z';
    const pastEnd = '2020-01-02T08:00:00.000Z';
    const pastRes = await request('/api/bookings', {
      method: 'POST',
      cookie: authCookie,
      body: {
        vehicleId: 1,
        startAt: pastStart,
        endAt: pastEnd,
        pickupType: 'BRANCH',
        receiverName: 'Test User',
        receiverPhone: '0905123456',
      },
    });
    assert.equal(pastRes.status, 400);

    const futureStart = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toISOString();
    const missingNameRes = await request('/api/bookings', {
      method: 'POST',
      cookie: authCookie,
      body: {
        vehicleId: 1,
        startAt: futureStart,
        endAt: futureEnd,
        pickupType: 'BRANCH',
        receiverName: '',
        receiverPhone: '0905123456',
      },
    });
    assert.equal(missingNameRes.status, 400);
  });

  await t.test('POST /api/ekyc/submissions without 3 files returns 400', async () => {
    const formData = new FormData();
    const res = await request('/api/ekyc/submissions', {
      method: 'POST',
      cookie: authCookie,
      body: formData,
    });
    assert.equal(res.status, 400);
  });

  await t.test('POST /api/wallets/request-otp with invalid provider BITCOIN returns 400', async () => {
    const res = await request('/api/wallets/request-otp', {
      method: 'POST',
      cookie: authCookie,
      body: { provider: 'BITCOIN', accountIdentifier: '0905123456', accountName: 'Test' },
    });
    assert.equal(res.status, 400);
  });

  await t.test('Chatbot session + "giá tiền từ 700-800" returns 200 with cars in 700000..800000', async () => {
    const sessionRes = await request('/api/chat/sessions', {
      method: 'POST',
      body: {},
    });
    assert.equal(sessionRes.status, 201);
    const publicId = sessionRes.data?.session?.public_id;
    assert.ok(publicId, 'Expected session public_id');

    const msgRes = await request(`/api/chat/sessions/${encodeURIComponent(publicId)}/messages`, {
      method: 'POST',
      body: { content: 'giá tiền từ 700-800' },
    });
    assert.ok(msgRes.status === 200 || msgRes.status === 201, `Expected 200 or 201, got ${msgRes.status}`);
    const cars = msgRes.data?.cars || msgRes.data?.assistantMessage?.cars || [];
    assert.ok(Array.isArray(cars) && cars.length > 0, 'Expected matching cars in 700k-800k range');
    for (const c of cars) {
      const price = Number(c.price_per_day);
      assert.ok(price >= 700000 && price <= 800000, `Car ${c.name} price ${price} out of 700000..800000`);
    }
  });
});
