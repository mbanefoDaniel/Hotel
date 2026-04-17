const { getSQL } = require('./_lib/db');
const { requireAdmin } = require('./_lib/auth');
const { cors } = require('./_lib/cors');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;

  const sql = getSQL();

  try {
    // GET — list rooms (public)
    if (req.method === 'GET') {
      const { type } = req.query;
      let rooms;
      if (type && type !== 'all') {
        rooms = await sql`SELECT * FROM rooms WHERE category = ${type} ORDER BY price ASC`;
      } else {
        rooms = await sql`SELECT * FROM rooms ORDER BY price ASC`;
      }
      return res.status(200).json({ rooms: rooms.map(r => ({ ...r, _id: r.id })) });
    }

    // POST — create room (admin)
    if (req.method === 'POST') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { name, type, category, description, price, size, bed, view, amenities, image, available } = req.body;
      if (!name || !type || !price) return res.status(400).json({ error: 'Name, type, and price required' });

      const result = await sql`
        INSERT INTO rooms (name, type, category, description, price, size, bed, view, amenities, image, available)
        VALUES (${name}, ${type}, ${category || 'deluxe'}, ${description || ''}, ${Number(price)}, ${size || ''}, ${bed || 'King Bed'}, ${view || 'City View'}, ${amenities || []}, ${image || ''}, ${available !== false})
        RETURNING *
      `;

      return res.status(201).json({ room: { ...result[0], _id: result[0].id } });
    }

    // PUT — update room (admin)
    if (req.method === 'PUT') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id, name, type, category, description, price, size, bed, view, amenities, image, available } = req.body;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`
        UPDATE rooms SET
          name = COALESCE(${name}, name),
          type = COALESCE(${type}, type),
          category = COALESCE(${category}, category),
          description = COALESCE(${description}, description),
          price = COALESCE(${price ? Number(price) : null}, price),
          size = COALESCE(${size}, size),
          bed = COALESCE(${bed}, bed),
          view = COALESCE(${view}, view),
          amenities = COALESCE(${amenities || null}, amenities),
          image = COALESCE(${image}, image),
          available = COALESCE(${typeof available === 'boolean' ? available : null}, available),
          updated_at = NOW()
        WHERE id = ${parseInt(id)}
      `;

      return res.status(200).json({ message: 'Room updated' });
    }

    // DELETE — delete room (admin)
    if (req.method === 'DELETE') {
      const admin = requireAdmin(req);
      if (!admin) return res.status(401).json({ error: 'Unauthorized' });

      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'ID required' });

      await sql`DELETE FROM rooms WHERE id = ${parseInt(id)}`;
      return res.status(200).json({ message: 'Room deleted' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Rooms error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
