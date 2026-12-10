import pg from 'pg';

const g = globalThis;
export const pool =
  g.__pcsmsPool ||
  new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== 'production') g.__pcsmsPool = pool;

export const query = (text, params) => pool.query(text, params);
