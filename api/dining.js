const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');
const { sanitizeInput, isValidEmail } = require('./_lib/sanitize');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // POST — create dining reservation (public)
    if (req.method === 'POST') {
      const clean = sanitizeInput(req.body);
      const { name, email, phone, restaurant, date, time, party_size, special_requests } = clean;

      if (!name || !email || !restaurant || !date || !time || !party_size) {
        return res.status(400).json({ error: 'All fields required' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      const confirmation_code = 'GLD-' + Date.now().toString(36).toUpperCase();
      const result = await sql`
        INSERT INTO dining_reservations (confirmation_code, restaurant, name, email, phone, date, time, party_size, special_requests, status)
        VALUES (${confirmation_code}, ${restaurant}, ${name}, ${email.toLowerCase()}, ${phone || ''}, ${date}, ${time}, ${Number(party_size)}, ${special_requests || ''}, 'pending')
        RETURNING *
      `;

      return res.status(201).json({ reservation: { ...result[0], _id: result[0].id }, message: 'Reservation created' });
    }

    // GET — list reservations (admin)
    if (req.method === 'GET') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 25, 100);
      const offset = (page - 1) * limit;

      const [reservations, countResult] = await Promise.all([
        sql`SELECT * FROM dining_reservations ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
        sql`SELECT COUNT(*) as total FROM dining_reservations`
      ]);
      const total = parseInt(countResult[0].total);
      return res.status(200).json({
        reservations: reservations.map(r => ({ ...r, _id: r.id })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    }

    // PUT — update reservation status (admin)
    if (req.method === 'PUT') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id, status } = req.body;
      if (!id || !status) return res.status(400).json({ error: 'ID and status required' });

      await sql`UPDATE dining_reservations SET status = ${status}, updated_at = NOW() WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Updated' });
    }

    // DELETE
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM dining_reservations WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Deleted' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Dining error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
