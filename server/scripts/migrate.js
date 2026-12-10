import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function run() {
  const schemaSql = await fs.readFile(path.join(rootDir, 'schema.sql'), 'utf8');
  await pool.query(schemaSql);

  const colRes = await pool.query(
    `SELECT data_type FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'id'`,
  );
  const userIdType = colRes.rows[0]?.data_type === 'uuid' ? 'UUID' : 'BIGINT';

  const migrationsDir = path.join(rootDir, 'migrations');
  const files = (await fs.readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const rawSql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    const sql = rawSql.replaceAll('{{USER_ID_TYPE}}', userIdType);
    await pool.query(sql);
    console.log(`Applied migration: ${file} (user_id=${userIdType})`);
  }
}

run()
  .then(() => {
    console.log('Migrations completed.');
    return pool.end();
  })
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
