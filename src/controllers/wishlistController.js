const db = require('../db');
const { hydrateProduct } = require('./productController');

async function getWishlist(req, res) {
  try {
    const rows = await db.query(
      `SELECT w.id AS wishlist_id, p.*, b.name AS brand_name, c.name AS category_name
       FROM wishlists w
       JOIN products p ON w.product_id = p.id
       JOIN brands b ON p.brand_id = b.id
       JOIN categories c ON p.category_id = c.id
       WHERE w.user_id = ?
       ORDER BY w.id DESC`,
      [req.user.id]
    );
    res.json({ items: rows.map(hydrateProduct) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function toggleWishlist(req, res) {
  try {
    const productId = Number(req.body.productId);
    const product = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
    if (!product) return res.status(404).json({ error: 'Laptop not found' });

    const existing = await db.get(
      'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    let added = false;
    if (existing) {
      await db.run('DELETE FROM wishlists WHERE id = ?', [existing.id]);
    } else {
      await db.run('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)', [req.user.id, productId]);
      added = true;
    }

    const rows = await db.query('SELECT product_id FROM wishlists WHERE user_id = ?', [req.user.id]);
    res.json({ added, productIds: rows.map((r) => r.product_id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function removeWishlist(req, res) {
  try {
    const productId = Number(req.params.productId);
    await db.run('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [req.user.id, productId]);
    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getWishlist,
  toggleWishlist,
  removeWishlist
};
