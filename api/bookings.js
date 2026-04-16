const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');
const { sanitizeInput, isValidEmail } = require('./_lib/sanitize');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // GET — list bookings (admin) or check availability (public)
    if (req.method === 'GET') {
      const { status, check_in, check_out, room_type, public: isPublic } = req.query;

      // Public availability check
      if (isPublic === 'true' && check_in && check_out) {
        let conflicts;
        if (room_type) {
          conflicts = await sql`SELECT COUNT(*) as count FROM bookings WHERE status != 'cancelled' AND check_in <= ${check_out} AND check_out >= ${check_in} AND room_type = ${room_type}`;
        } else {
          conflicts = await sql`SELECT COUNT(*) as count FROM bookings WHERE status != 'cancelled' AND check_in <= ${check_out} AND check_out >= ${check_in}`;
        }
        const count = parseInt(conflicts[0].count);
        return res.status(200).json({ available: count === 0, conflicts: count });
      }

      // Admin — list all bookings
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const page = parseInt(req.query.page) || 1;
      const limit = Math.min(parseInt(req.query.limit) || 25, 100);
      const offset = (page - 1) * limit;

      let bookings, countResult;
      if (status && status !== 'all') {
        [bookings, countResult] = await Promise.all([
          sql`SELECT * FROM bookings WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*) as total FROM bookings WHERE status = ${status}`
        ]);
      } else {
        [bookings, countResult] = await Promise.all([
          sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*) as total FROM bookings`
        ]);
      }

      const total = parseInt(countResult[0].total);
      return res.status(200).json({
        bookings: bookings.map(b => ({ ...b, _id: b.id })),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    }

    // POST — create new booking
    if (req.method === 'POST') {
      const clean = sanitizeInput(req.body);
      const {
        guest_name, guest_email, guest_phone,
        check_in, check_out, room_type, guests, special_requests
      } = clean;

      if (!guest_name || !guest_email || !check_in || !check_out || !room_type) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      if (!isValidEmail(guest_email)) {
        return res.status(400).json({ error: 'Invalid email address' });
      }

      // Get room price
      const roomRows = await sql`SELECT price, name FROM rooms WHERE type = ${room_type} LIMIT 1`;
      const nights = Math.ceil((new Date(check_out) - new Date(check_in)) / (1000 * 60 * 60 * 24));
      const price_per_night = roomRows.length > 0 ? roomRows[0].price : 450;
      const room_name = roomRows.length > 0 ? roomRows[0].name : room_type;
      const total_price = price_per_night * nights;
      const confirmation_code = 'GL-' + Date.now().toString(36).toUpperCase();

      const result = await sql`
        INSERT INTO bookings (confirmation_code, room_type, room_name, guest_name, guest_email, guest_phone, check_in, check_out, nights, guests, special_requests, price_per_night, total_price, status)
        VALUES (${confirmation_code}, ${room_type}, ${room_name}, ${guest_name}, ${guest_email.toLowerCase()}, ${guest_phone || ''}, ${check_in}, ${check_out}, ${nights}, ${guests || '2 Adults'}, ${special_requests || ''}, ${price_per_night}, ${total_price}, 'pending')
        RETURNING *
      `;

      const booking = { ...result[0], _id: result[0].id };
      return res.status(201).json({ booking, message: 'Booking created successfully' });
    }

    // PUT — update booking status (admin)
    if (req.method === 'PUT') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id, status: newStatus, notes } = req.body;
      if (!id || !newStatus) return res.status(400).json({ error: 'ID and status required' });

      const validStatuses = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'];
      if (!validStatuses.includes(newStatus)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      if (notes !== undefined) {
        await sql`UPDATE bookings SET status = ${newStatus}, admin_notes = ${notes}, updated_at = NOW() WHERE id = ${parseInt(id)}`;
      } else {
        await sql`UPDATE bookings SET status = ${newStatus}, updated_at = NOW() WHERE id = ${parseInt(id)}`;
      }

      return res.status(200).json({ message: 'Booking updated' });
    }

    // DELETE — delete booking (admin)
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM bookings WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Booking deleted' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Bookings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
