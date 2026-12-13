import mysql from 'mysql2/promise';

let pool = null;
let mysqlConnected = false;
let lastConnectionError = null;

export async function initDatabasePool() {
  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const database = process.env.DB_NAME;

  if (!host || !user || !database) {
    mysqlConnected = false;
    lastConnectionError = 'MySQL environment variables not configured; using server-side memory store.';
    return { connected: false, mode: 'memory-fallback', reason: lastConnectionError };
  }

  try {
    pool = mysql.createPool({
      host,
      port: Number(process.env.DB_PORT || 3306),
      user,
      password: process.env.DB_PASSWORD || '',
      database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    });

    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    mysqlConnected = true;
    lastConnectionError = null;
    return { connected: true, mode: 'mysql', reason: null };
  } catch (err) {
    mysqlConnected = false;
    lastConnectionError = err.message;
    pool = null;
    return { connected: false, mode: 'memory-fallback', reason: err.message };
  }
}

export function getPool() {
  return pool;
}

export function isMysqlConnected() {
  return mysqlConnected && pool !== null;
}

export function getDatabaseStatus() {
  return {
    connected: isMysqlConnected(),
    mode: isMysqlConnected() ? 'mysql' : 'memory-fallback',
    reason: lastConnectionError,
  };
}
