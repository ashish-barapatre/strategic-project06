const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const usePostgres = Boolean(env.databaseUrl);

let sqliteDb = null;
let pgPool = null;

function getSqliteDb() {
  if (!sqliteDb) {
    const { DatabaseSync } = require('node:sqlite');
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const dbPath = path.join(dataDir, 'ab_laptops.db');
    sqliteDb = new DatabaseSync(dbPath);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

function getPgPool() {
  if (!pgPool) {
    const { Pool } = require('pg');
    pgPool = new Pool({
      connectionString: env.databaseUrl,
      ssl: { rejectUnauthorized: false }
    });
  }
  return pgPool;
}

/**
 * Convert `?` placeholders to `$1, $2, ...` for PostgreSQL.
 */
function toPgParams(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

async function query(sql, params = []) {
  if (usePostgres) {
    const pool = getPgPool();
    const res = await pool.query(toPgParams(sql), params);
    return res.rows;
  }
  const db = getSqliteDb();
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

async function get(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

async function run(sql, params = []) {
  if (usePostgres) {
    const pool = getPgPool();
    let pgSql = toPgParams(sql).trim();
    const isInsert = /^insert\s+/i.test(pgSql);
    if (isInsert && !/\breturning\b/i.test(pgSql)) {
      pgSql += ' RETURNING id';
    }
    const res = await pool.query(pgSql, params);
    return {
      lastID: isInsert && res.rows[0] ? res.rows[0].id : null,
      changes: res.rowCount
    };
  }
  const db = getSqliteDb();
  const stmt = db.prepare(sql);
  const info = stmt.run(...params);
  return {
    lastID: Number(info.lastInsertRowid || 0),
    changes: Number(info.changes || 0)
  };
}

async function exec(sql) {
  if (usePostgres) {
    const pool = getPgPool();
    await pool.query(sql);
    return;
  }
  const db = getSqliteDb();
  db.exec(sql);
}

module.exports = {
  usePostgres,
  query,
  get,
  run,
  exec
};
