const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken } = require('../middleware/auth');
const { saveUploadedImage } = require('../middleware/upload');
const { hydrateProduct } = require('./productController');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const admin = await db.get('SELECT * FROM admins WHERE email = ?', [String(email).trim().toLowerCase()]);
    if (!admin) return res.status(401).json({ error: 'Invalid admin credentials' });

    const valid = await bcrypt.compare(String(password), admin.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid admin credentials' });

    const token = signToken({ id: admin.id, email: admin.email, name: admin.name, role: 'admin' }, '12h');
    res.json({
      token,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getStats(_req, res) {
  try {
    const usersRow = await db.get('SELECT COUNT(*) AS cnt FROM users');
    const productsRow = await db.get('SELECT COUNT(*) AS cnt FROM products');
    const ordersRow = await db.get('SELECT COUNT(*) AS cnt FROM orders');
    const revenueRow = await db.get("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE order_status != 'Cancelled'");
    const lowStock = await db.query('SELECT id, name, stock FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 5');

    res.json({
      stats: {
        total_users: Number(usersRow.cnt || 0),
        total_products: Number(productsRow.cnt || 0),
        total_orders: Number(ordersRow.cnt || 0),
        total_revenue: Number(Number(revenueRow.total || 0).toFixed(2)),
        low_stock: lowStock
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createProduct(req, res) {
  try {
    const {
      name, model_number, brand_id, category_id,
      price, original_price, processor, ram, storage, graphics,
      display_size, display_resolution, battery, os, warranty,
      stock = 10, description, images = [], is_featured = false, is_bestseller = false
    } = req.body;

    if (!name || !model_number || !brand_id || !category_id || price === undefined || !processor || !ram || !storage) {
      return res.status(400).json({ error: 'Missing required laptop fields' });
    }

    const numPrice = Number(price);
    const numOriginal = Number(original_price || price);
    const discount = numOriginal > numPrice
      ? Math.round(((numOriginal - numPrice) / numOriginal) * 100)
      : 0;

    const slug = `${slugify(name)}-${Date.now().toString().slice(-4)}`;
    const imageList = Array.isArray(images) && images.length > 0
      ? images
      : ['/images/laptops/ultrabook-front.svg'];

    const result = await db.run(
      `INSERT INTO products (
        name, model_number, slug, brand_id, category_id,
        price, original_price, discount_percent,
        processor, ram, storage, graphics,
        display_size, display_resolution, battery, os, warranty,
        stock, description, images, is_featured, is_bestseller
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(), model_number.trim(), slug, Number(brand_id), Number(category_id),
        numPrice, numOriginal, discount,
        processor, ram, storage, graphics || 'Integrated Graphics',
        display_size || '14-inch', display_resolution || '1920 x 1080 FHD',
        battery || '60Wh', os || 'Windows 11 Home', warranty || '1 Year Standard Warranty',
        Number(stock), description || 'High-performance laptop from AB.',
        JSON.stringify(imageList), is_featured ? 1 : 0, is_bestseller ? 1 : 0
      ]
    );

    const created = await db.get(
      `SELECT p.*, b.name AS brand_name, c.name AS category_name
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [result.lastID]
    );
    res.status(201).json({ product: hydrateProduct(created) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateProduct(req, res) {
  try {
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Laptop not found' });

    const merged = {
      name: req.body.name ?? existing.name,
      model_number: req.body.model_number ?? existing.model_number,
      brand_id: Number(req.body.brand_id ?? existing.brand_id),
      category_id: Number(req.body.category_id ?? existing.category_id),
      price: Number(req.body.price ?? existing.price),
      original_price: Number(req.body.original_price ?? existing.original_price),
      processor: req.body.processor ?? existing.processor,
      ram: req.body.ram ?? existing.ram,
      storage: req.body.storage ?? existing.storage,
      graphics: req.body.graphics ?? existing.graphics,
      display_size: req.body.display_size ?? existing.display_size,
      display_resolution: req.body.display_resolution ?? existing.display_resolution,
      battery: req.body.battery ?? existing.battery,
      os: req.body.os ?? existing.os,
      warranty: req.body.warranty ?? existing.warranty,
      stock: Number(req.body.stock ?? existing.stock),
      description: req.body.description ?? existing.description,
      images: Array.isArray(req.body.images) ? JSON.stringify(req.body.images) : existing.images,
      is_featured: req.body.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured,
      is_bestseller: req.body.is_bestseller !== undefined ? (req.body.is_bestseller ? 1 : 0) : existing.is_bestseller
    };

    const discount = merged.original_price > merged.price
      ? Math.round(((merged.original_price - merged.price) / merged.original_price) * 100)
      : 0;

    await db.run(
      `UPDATE products SET
        name = ?, model_number = ?, brand_id = ?, category_id = ?,
        price = ?, original_price = ?, discount_percent = ?,
        processor = ?, ram = ?, storage = ?, graphics = ?,
        display_size = ?, display_resolution = ?, battery = ?, os = ?, warranty = ?,
        stock = ?, description = ?, images = ?, is_featured = ?, is_bestseller = ?
       WHERE id = ?`,
      [
        merged.name, merged.model_number, merged.brand_id, merged.category_id,
        merged.price, merged.original_price, discount,
        merged.processor, merged.ram, merged.storage, merged.graphics,
        merged.display_size, merged.display_resolution, merged.battery, merged.os, merged.warranty,
        merged.stock, merged.description, merged.images, merged.is_featured, merged.is_bestseller,
        id
      ]
    );

    const updated = await db.get(
      `SELECT p.*, b.name AS brand_name, c.name AS category_name
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    res.json({ product: hydrateProduct(updated) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteProduct(req, res) {
  try {
    const id = Number(req.params.id);
    await db.run('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createCategory(req, res) {
  try {
    const { name, description = '', icon = 'laptop' } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Category name is required' });
    const slug = slugify(name);
    const result = await db.run(
      'INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)',
      [name.trim(), slug, description.trim(), icon]
    );
    const category = await db.get('SELECT * FROM categories WHERE id = ?', [result.lastID]);
    res.status(201).json({ category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteCategory(req, res) {
  try {
    await db.run('DELETE FROM categories WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createBrand(req, res) {
  try {
    const { name, description = '', logo_url = '' } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Brand name is required' });
    const slug = slugify(name);
    const result = await db.run(
      'INSERT INTO brands (name, slug, logo_url, description) VALUES (?, ?, ?, ?)',
      [name.trim(), slug, logo_url, description.trim()]
    );
    const brand = await db.get('SELECT * FROM brands WHERE id = ?', [result.lastID]);
    res.status(201).json({ brand });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteBrand(req, res) {
  try {
    await db.run('DELETE FROM brands WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Brand deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listAllOrders(_req, res) {
  try {
    const orders = await db.query('SELECT * FROM orders ORDER BY id DESC');
    const enriched = [];
    for (const o of orders) {
      const items = await db.query('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
      enriched.push({ ...o, items });
    }
    res.json({ orders: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const id = Number(req.params.id);
    const { order_status, payment_status } = req.body;
    const allowed = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (order_status && !allowed.includes(order_status)) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    const existing = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    await db.run(
      'UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?',
      [order_status || existing.order_status, payment_status || existing.payment_status, id]
    );
    const updated = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listUsers(_req, res) {
  try {
    const users = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(o.total_amount), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id
       ORDER BY u.id DESC`
    );
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listAllReviews(_req, res) {
  try {
    const reviews = await db.query(
      `SELECT r.*, p.name AS product_name
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       ORDER BY r.id DESC`
    );
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteReview(req, res) {
  try {
    const id = Number(req.params.id);
    const rev = await db.get('SELECT product_id FROM reviews WHERE id = ?', [id]);
    await db.run('DELETE FROM reviews WHERE id = ?', [id]);
    if (rev) {
      const stats = await db.get(
        'SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?',
        [rev.product_id]
      );
      await db.run(
        'UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?',
        [Number(Number(stats.avg_rating || 0).toFixed(1)), Number(stats.cnt || 0), rev.product_id]
      );
    }
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function handleImageUpload(req, res) {
  try {
    const url = await saveUploadedImage(req.file);
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

module.exports = {
  adminLogin,
  getStats,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  deleteCategory,
  createBrand,
  deleteBrand,
  listAllOrders,
  updateOrderStatus,
  listUsers,
  listAllReviews,
  deleteReview,
  handleImageUpload
};
