const mysql = require('mysql2/promise');
const cfg = require('./config');

const pool = mysql.createPool({
  ...cfg,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: true, // DATE/TIME come back as plain strings
});

// query() returns the rows (SELECT) or the result header with insertId/affectedRows (INSERT/UPDATE)
const wrap = conn => ({ query: async (sql, params) => (await conn.query(sql, params))[0] });

module.exports = {
  pool,
  ...wrap(pool),
  // Run several statements atomically
  async tx(fn) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(wrap(conn));
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};
