const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');
const { sanitizeInput, isValidEmail } = require('./_lib/sanitize');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // GET — list gift cards (admin only)
    if (req.method === 'GET') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 25, 100);
      const offset = (page - 1) * limit;
      const status = req.query.status;

      let cards, countResult;
      if (status && status !== 'all') {
        [cards, countResult] = await Promise.all([
          sql`SELECT * FROM gift_cards WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*) as total FROM gift_cards WHERE status = ${status}`
        ]);
      } else {
        [cards, countResult] = await Promise.all([
          sql`SELECT * FROM gift_cards ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*) as total FROM gift_cards`
        ]);
      }

      const total = parseInt(countResult[0].total);
      return res.status(200).json({
        giftCards: cards.map(c => ({ ...c, _id: c.id })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    }

    // POST — purchase a gift card (public)
    if (req.method === 'POST') {
      const clean = sanitizeInput(req.body);
      const {
        tier, amount,
        recipient_name, recipient_email, message,
        delivery_date,
        sender_name, sender_email, sender_phone
      } = clean;

      if (!tier || !amount || !recipient_name || !recipient_email || !sender_name || !sender_email) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      if (!isValidEmail(recipient_email) || !isValidEmail(sender_email)) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      const numAmount = parseInt(amount);
      if (isNaN(numAmount) || numAmount < 50 || numAmount > 5000) {
        return res.status(400).json({ error: 'Amount must be between $50 and $5,000' });
      }

      const code = 'GC-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).toUpperCase().slice(2, 5);

      const result = await sql`
        INSERT INTO gift_cards (code, tier, amount, recipient_name, recipient_email, message, delivery_date, sender_name, sender_email, sender_phone, status)
        VALUES (${code}, ${tier}, ${numAmount}, ${recipient_name}, ${recipient_email.toLowerCase()}, ${message || ''}, ${delivery_date || null}, ${sender_name}, ${sender_email.toLowerCase()}, ${sender_phone || ''}, 'active')
        RETURNING *
      `;

      const giftCard = { ...result[0], _id: result[0].id };
      return res.status(201).json({ giftCard, message: 'Gift card purchased successfully' });
    }

    // PUT — update gift card status (admin)
    if (req.method === 'PUT') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id, status: newStatus } = req.body;
      if (!id || !newStatus) return res.status(400).json({ error: 'ID and status required' });

      const validStatuses = ['active', 'redeemed', 'expired', 'cancelled'];
      if (!validStatuses.includes(newStatus)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      await sql`UPDATE gift_cards SET status = ${newStatus}, updated_at = NOW() WHERE id = ${id}`;
      return res.status(200).json({ message: 'Gift card updated' });
    }

    // DELETE — remove gift card (admin)
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM gift_cards WHERE id = ${id}`;
      return res.status(200).json({ message: 'Gift card deleted' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Gift cards error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
