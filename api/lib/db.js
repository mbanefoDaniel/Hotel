const { neon } = require('@neondatabase/serverless');

let _sql = null;

function getSQL() {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL environment variable not set');
  _sql = neon(url);
  return _sql;
}

module.exports = { getSQL };
