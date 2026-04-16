const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');
const { isValidEmail } = require('./_lib/sanitize');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // POST — subscribe (public)
    if (req.method === 'POST') {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email required' });
      if (!isValidEmail(email)) return res.status(400).json({ error: 'Invalid email address' });

      const normalized = email.toLowerCase();
      const existing = await sql`SELECT id FROM newsletter WHERE email = ${normalized} LIMIT 1`;
      if (existing.length > 0) return res.status(200).json({ message: 'Already subscribed' });

      await sql`INSERT INTO newsletter (email, active) VALUES (${normalized}, true)`;
      return res.status(201).json({ message: 'Subscribed successfully' });
    }

    // GET — list subscribers (admin)
    if (req.method === 'GET') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 25, 100);
      const offset = (page - 1) * limit;

      const [subscribers, countResult] = await Promise.all([
        sql`SELECT * FROM newsletter ORDER BY subscribed_at DESC LIMIT ${limit} OFFSET ${offset}`,
        sql`SELECT COUNT(*) as total FROM newsletter`
      ]);
      const total = parseInt(countResult[0].total);
      return res.status(200).json({
        subscribers: subscribers.map(s => ({ ...s, _id: s.id })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    }

    // DELETE — unsubscribe (admin)
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM newsletter WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Deleted' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Newsletter error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
