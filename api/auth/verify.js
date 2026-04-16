const { requireAdmin } = require('../lib/auth');
const { cors } = require('../lib/cors');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = requireAdmin(req);
  if (!admin) return res.status(401).json({ error: 'Unauthorized' });

  res.status(200).json({ valid: true, admin: { email: admin.email } });
};
