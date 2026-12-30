const db = require('../db');

async function listProductReviews(req, res) {
  try {
    const productId = Number(req.params.productId);
    const reviews = await db.query(
      'SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC',
      [productId]
    );
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createReview(req, res) {
  try {
    const productId = Number(req.params.productId);
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();

    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    if (comment.length < 4) {
      return res.status(400).json({ error: 'Review comment must be at least 4 characters' });
    }

    const product = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
    if (!product) return res.status(404).json({ error: 'Laptop not found' });

    const user = await db.get('SELECT id, name FROM users WHERE id = ?', [req.user.id]);
    const reviewerName = user ? user.name : 'AB Customer';

    const result = await db.run(
      'INSERT INTO reviews (product_id, user_id, reviewer_name, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [productId, req.user.id, reviewerName, rating, comment]
    );

    const stats = await db.get(
      'SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?',
      [productId]
    );
    await db.run(
      'UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?',
      [Number(Number(stats.avg_rating || 5).toFixed(1)), Number(stats.cnt || 0), productId]
    );

    const review = await db.get('SELECT * FROM reviews WHERE id = ?', [result.lastID]);
    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  listProductReviews,
  createReview
};
