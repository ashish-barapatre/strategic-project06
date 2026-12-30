const db = require('./index');

const pk = db.usePostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
const num = db.usePostgres ? 'DOUBLE PRECISION' : 'REAL';
const ts = db.usePostgres ? 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' : 'DATETIME DEFAULT CURRENT_TIMESTAMP';
const boolType = db.usePostgres ? 'BOOLEAN' : 'INTEGER';
const boolFalse = db.usePostgres ? 'FALSE' : '0';

async function initSchema() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id ${pk},
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT DEFAULT '',
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS admins (
      id ${pk},
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'superadmin',
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS categories (
      id ${pk},
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      icon TEXT DEFAULT 'laptop',
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS brands (
      id ${pk},
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      logo_url TEXT DEFAULT '',
      description TEXT DEFAULT '',
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS products (
      id ${pk},
      name TEXT NOT NULL,
      model_number TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      price ${num} NOT NULL CHECK (price >= 0),
      original_price ${num} NOT NULL CHECK (original_price >= 0),
      discount_percent INTEGER DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 95),
      processor TEXT NOT NULL,
      ram TEXT NOT NULL,
      storage TEXT NOT NULL,
      graphics TEXT NOT NULL,
      display_size TEXT NOT NULL,
      display_resolution TEXT NOT NULL,
      battery TEXT NOT NULL,
      os TEXT NOT NULL,
      warranty TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 10 CHECK (stock >= 0),
      description TEXT NOT NULL,
      images TEXT NOT NULL DEFAULT '[]',
      is_featured ${boolType} DEFAULT ${boolFalse},
      is_bestseller ${boolType} DEFAULT ${boolFalse},
      rating_avg ${num} DEFAULT 4.5,
      rating_count INTEGER DEFAULT 0,
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id ${pk},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
      created_at ${ts},
      UNIQUE(user_id, product_id)
    )`,
    `CREATE TABLE IF NOT EXISTS orders (
      id ${pk},
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'COD',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      order_status TEXT NOT NULL DEFAULT 'Placed',
      subtotal ${num} NOT NULL,
      discount_total ${num} NOT NULL DEFAULT 0,
      total_amount ${num} NOT NULL,
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id ${pk},
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_image TEXT DEFAULT '',
      unit_price ${num} NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total ${num} NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS wishlists (
      id ${pk},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at ${ts},
      UNIQUE(user_id, product_id)
    )`,
    `CREATE TABLE IF NOT EXISTS reviews (
      id ${pk},
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reviewer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS addresses (
      id ${pk},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT DEFAULT 'Home',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'India',
      is_default ${boolType} DEFAULT ${boolFalse},
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id ${pk},
      email TEXT NOT NULL UNIQUE,
      created_at ${ts}
    )`,
    `CREATE TABLE IF NOT EXISTS contact_messages (
      id ${pk},
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at ${ts}
    )`
  ];

  for (const sql of statements) {
    await db.exec(sql);
  }
}

module.exports = { initSchema };
