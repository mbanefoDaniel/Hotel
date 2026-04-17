const bcrypt = require('bcryptjs');
const { getSQL } = require('../_lib/db');
const { cors } = require('../_lib/cors');

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const sql = getSQL();

    // Create tables
    await sql`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS rooms (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT UNIQUE NOT NULL,
        category TEXT DEFAULT 'deluxe',
        description TEXT DEFAULT '',
        price INTEGER NOT NULL,
        size TEXT DEFAULT '',
        bed TEXT DEFAULT 'King Bed',
        view TEXT DEFAULT 'City View',
        amenities TEXT[] DEFAULT '{}',
        image TEXT DEFAULT '',
        available BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        confirmation_code TEXT UNIQUE NOT NULL,
        room_type TEXT NOT NULL,
        room_name TEXT DEFAULT '',
        guest_name TEXT NOT NULL,
        guest_email TEXT NOT NULL,
        guest_phone TEXT DEFAULT '',
        check_in DATE NOT NULL,
        check_out DATE NOT NULL,
        nights INTEGER NOT NULL,
        guests TEXT DEFAULT '2 Adults',
        special_requests TEXT DEFAULT '',
        price_per_night INTEGER,
        total_price INTEGER,
        status TEXT DEFAULT 'pending',
        admin_notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS dining_reservations (
        id SERIAL PRIMARY KEY,
        confirmation_code TEXT UNIQUE NOT NULL,
        restaurant TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        date DATE NOT NULL,
        time TEXT NOT NULL,
        party_size INTEGER NOT NULL,
        special_requests TEXT DEFAULT '',
        status TEXT DEFAULT 'pending',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        subject TEXT DEFAULT 'General Inquiry',
        message TEXT NOT NULL,
        read BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS newsletter (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        active BOOLEAN DEFAULT true,
        subscribed_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS gift_cards (
        id SERIAL PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        tier TEXT NOT NULL,
        amount INTEGER NOT NULL,
        recipient_name TEXT NOT NULL,
        recipient_email TEXT NOT NULL,
        message TEXT DEFAULT '',
        delivery_date DATE,
        sender_name TEXT NOT NULL,
        sender_email TEXT NOT NULL,
        sender_phone TEXT DEFAULT '',
        status TEXT DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ
      )
    `;

    // Migrate: add updated_at to gift_cards if missing (for existing databases)
    await sql`ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ`;

    // Seed admin
    const existing = await sql`SELECT id FROM admins WHERE email = ${(process.env.ADMIN_EMAIL || 'admin@grandluxe.com').toLowerCase()} LIMIT 1`;
    if (existing.length === 0) {
      const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'GrandLuxe2024!', 12);
      await sql`
        INSERT INTO admins (name, email, password, role)
        VALUES ('Hotel Admin', ${(process.env.ADMIN_EMAIL || 'admin@grandluxe.com').toLowerCase()}, ${hashedPassword}, 'admin')
      `;
    }

    // Seed rooms
    const roomCount = await sql`SELECT COUNT(*) as count FROM rooms`;
    if (parseInt(roomCount[0].count) === 0) {
      const rooms = [
        { name: 'Grand Deluxe Room', type: 'grand-deluxe', category: 'deluxe', description: 'Elegantly appointed with custom furnishings, marble bathroom, and floor-to-ceiling windows offering stunning city views.', price: 450, size: '45 m²', bed: 'King Bed', view: 'City View', amenities: ['Rain Shower', 'Mini Bar', 'Smart TV', 'Nespresso'], image: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=700&h=500&fit=crop&q=80' },
        { name: 'Superior Deluxe Room', type: 'superior-deluxe', category: 'deluxe', description: 'A spacious retreat featuring a separate sitting area, premium bedding, and a luxurious soaking tub with garden views.', price: 580, size: '55 m²', bed: 'King Bed', view: 'Garden View', amenities: ['Bathtub', 'Balcony', 'Smart TV', 'Nespresso'], image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=700&h=500&fit=crop&q=80' },
        { name: 'Premier Suite', type: 'premier-suite', category: 'suite', description: 'An expansive suite with distinct living and sleeping areas, walk-in closet, dual vanity bathroom, and panoramic skyline views.', price: 780, size: '72 m²', bed: 'King Bed', view: 'Panoramic', amenities: ['Living Room', 'Walk-in Closet', 'Butler Service', 'Dual Vanity'], image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=700&h=500&fit=crop&q=80' },
        { name: 'Executive Suite', type: 'executive-suite', category: 'suite', description: 'Designed for the distinguished traveler, featuring a private study, Nespresso machine, premium minibar, and a marble en-suite.', price: 950, size: '85 m²', bed: 'King Bed', view: 'Park View', amenities: ['Private Study', 'Premium Minibar', 'Marble Bathroom', 'Butler'], image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=700&h=500&fit=crop&q=80' },
        { name: 'Royal Penthouse', type: 'royal-penthouse', category: 'penthouse', description: 'The crown jewel of Grand Luxe. A private terrace, grand piano, personal butler, and 360-degree views of the city skyline.', price: 1450, size: '120 m²', bed: 'King Bed', view: '360° View', amenities: ['Private Terrace', 'Grand Piano', 'Butler', 'Jacuzzi'], image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=700&h=500&fit=crop&q=80' },
        { name: 'Presidential Suite', type: 'presidential-suite', category: 'penthouse', description: 'An iconic two-story suite with private dining room, heated plunge pool, home cinema, and dedicated service team.', price: 2800, size: '200 m²', bed: 'King Bed', view: 'Skyline', amenities: ['Plunge Pool', 'Cinema', '2 Floors', 'Private Dining', 'Sauna'], image: 'https://images.unsplash.com/photo-1602002418816-5c0aeef426aa?w=700&h=500&fit=crop&q=80' }
      ];

      for (const r of rooms) {
        await sql`
          INSERT INTO rooms (name, type, category, description, price, size, bed, view, amenities, image)
          VALUES (${r.name}, ${r.type}, ${r.category}, ${r.description}, ${r.price}, ${r.size}, ${r.bed}, ${r.view}, ${r.amenities}, ${r.image})
        `;
      }
    }

    // Create indexes
    await sql`CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(check_in, check_out)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings(guest_email)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_gift_cards_status ON gift_cards(status)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_gift_cards_email ON gift_cards(sender_email)`;

    res.status(200).json({ message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
