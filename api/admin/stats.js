const { getSQL } = require('../_lib/db');
const { requireAdmin } = require('../_lib/auth');
const { cors } = require('../_lib/cors');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = requireAdmin(req);
  if (!admin) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const sql = getSQL();

    const [
      bookingStats,
      revenueResult,
      messageStats,
      subscriberCount,
      diningCount,
      roomCount,
      giftCardStats,
      recentBookings,
      recentMessages
    ] = await Promise.all([
      sql`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed
        FROM bookings`,
      sql`SELECT COALESCE(SUM(total_price), 0) as total FROM bookings WHERE status IN ('confirmed', 'checked_in', 'checked_out')`,
      sql`SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE read = false) as unread
        FROM messages`,
      sql`SELECT COUNT(*) as count FROM newsletter WHERE active = true`,
      sql`SELECT COUNT(*) as count FROM dining_reservations`,
      sql`SELECT COUNT(*) as count FROM rooms`,
      sql`SELECT
        COUNT(*) as total,
        COALESCE(SUM(amount), 0) as revenue,
        COUNT(*) FILTER (WHERE status = 'active') as active
        FROM gift_cards`,
      sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 5`,
      sql`SELECT * FROM messages ORDER BY created_at DESC LIMIT 5`
    ]);

    res.status(200).json({
      stats: {
        bookings: {
          total: parseInt(bookingStats[0].total),
          pending: parseInt(bookingStats[0].pending),
          confirmed: parseInt(bookingStats[0].confirmed)
        },
        revenue: parseInt(revenueResult[0].total) || 0,
        messages: {
          total: parseInt(messageStats[0].total),
          unread: parseInt(messageStats[0].unread)
        },
        subscribers: parseInt(subscriberCount[0].count),
        dining: parseInt(diningCount[0].count),
        rooms: parseInt(roomCount[0].count),
        giftCards: {
          total: parseInt(giftCardStats[0].total),
          revenue: parseInt(giftCardStats[0].revenue) || 0,
          active: parseInt(giftCardStats[0].active)
        }
      },
      recentBookings,
      recentMessages
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
