import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { pool } from './db.js';
import authRoutes from './routes/auth.js';
import carsRoutes from './routes/cars.js';
import ekycRoutes from './routes/ekyc.js';
import bookingsRoutes from './routes/bookings.js';
import paymentsRoutes from './routes/payments.js';
import contentRoutes from './routes/content.js';
import supportRoutes from './routes/support.js';
import chatRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';
import promotionsRoutes from './routes/promotions.js';
import reviewsRoutes from './routes/reviews.js';
import walletsRoutes from './routes/wallets.js';
import notificationsRoutes from './routes/notifications.js';
import { startExpireBookingsJob } from './jobs/expireBookings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 4000);

app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:1234')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ ok: true, database: 'connected' });
  } catch (error) {
    return res.status(503).json({ ok: false, message: error.message });
  }
});

app.use('/api', authRoutes);
app.use('/api', carsRoutes);
app.use('/api', ekycRoutes);
app.use('/api', bookingsRoutes);
app.use('/api', paymentsRoutes);
app.use('/api', contentRoutes);
app.use('/api', supportRoutes);
app.use('/api', chatRoutes);
app.use('/api', adminRoutes);
app.use('/api', promotionsRoutes);
app.use('/api', reviewsRoutes);
app.use('/api', walletsRoutes);
app.use('/api', notificationsRoutes);

app.use((err, _req, res, _next) => {
  if (err?.message) {
    return res.status(400).json({ message: err.message });
  }
  return res.status(500).json({ message: 'Lỗi hệ thống.' });
});

startExpireBookingsJob();
app.listen(port, () => console.log(`Carent AI API running at http://localhost:${port}`));
