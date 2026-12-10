import pg from 'pg';

const { Pool } = pg;
const connStr = process.env.DATABASE_URL || '';
const needsSsl = connStr.includes('render.com') || connStr.includes('sslmode=require') || process.env.DB_SSL === 'true';

export const pool = new Pool({
  connectionString: connStr,
  ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});
