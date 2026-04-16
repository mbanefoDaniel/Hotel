const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');
const { sanitizeInput, isValidEmail } = require('./_lib/sanitize');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // POST — submit contact form (public)
    if (req.method === 'POST') {
      const clean = sanitizeInput(req.body);
      const { first_name, last_name, email, phone, subject, message } = clean;

      if (!first_name || !last_name || !email || !message) {
        return res.status(400).json({ error: 'Name, email, and message required' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      await sql`
        INSERT INTO messages (first_name, last_name, email, phone, subject, message)
        VALUES (${first_name}, ${last_name}, ${email.toLowerCase()}, ${phone || ''}, ${subject || 'General Inquiry'}, ${message})
      `;
      return res.status(201).json({ message: 'Message sent successfully' });
    }

    // GET — list messages (admin)
    if (req.method === 'GET') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 25, 100);
      const offset = (page - 1) * limit;

      const [messages, countResult] = await Promise.all([
        sql`SELECT * FROM messages ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
        sql`SELECT COUNT(*) as total FROM messages`
      ]);
      const total = parseInt(countResult[0].total);
      return res.status(200).json({
        messages: messages.map(m => ({ ...m, _id: m.id })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    }

    // PUT — mark message as read (admin)
    if (req.method === 'PUT') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id, read } = req.body;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`UPDATE messages SET read = ${read !== false} WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Updated' });
    }

    // DELETE — delete message (admin)
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM messages WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Deleted' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Contact error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
