const db = require('../db');
const { hydrateProduct } = require('./productController');

async function buildCartResponse(userId) {
  const rows = await db.query(
    `SELECT ci.id AS cart_item_id, ci.quantity, p.*,
            b.name AS brand_name, c.name AS category_name
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id
     JOIN brands b ON p.brand_id = b.id
     JOIN categories c ON p.category_id = c.id
     WHERE ci.user_id = ?
     ORDER BY ci.id DESC`,
    [userId]
  );

  let subtotal = 0;
  let originalTotal = 0;
  const items = rows.map((row) => {
    const product = hydrateProduct(row);
    const qty = Number(row.quantity);
    const lineTotal = Number(product.price) * qty;
    const lineOriginal = Number(product.original_price) * qty;
    subtotal += lineTotal;
    originalTotal += lineOriginal;
    return {
      cart_item_id: row.cart_item_id,
      product_id: product.id,
      quantity: qty,
      line_total: lineTotal,
      product
    };
  });

  const discountTotal = Math.max(0, originalTotal - subtotal);
  return {
    items,
    summary: {
      item_count: items.reduce((acc, i) => acc + i.quantity, 0),
      original_total: Number(originalTotal.toFixed(2)),
      discount_total: Number(discountTotal.toFixed(2)),
      subtotal: Number(subtotal.toFixed(2)),
      total: Number(subtotal.toFixed(2))
    }
  };
}

async function getCart(req, res) {
  try {
    const cart = await buildCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addToCart(req, res) {
  try {
    const productId = Number(req.body.productId);
    const quantity = Math.max(1, Number(req.body.quantity || 1));

    const product = await db.get('SELECT id, stock FROM products WHERE id = ?', [productId]);
    if (!product) return res.status(404).json({ error: 'Laptop not found' });
    if (product.stock <= 0) return res.status(400).json({ error: 'This laptop is currently out of stock' });

    const existing = await db.get(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + quantity);
      await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing.id]);
    } else {
      const cappedQty = Math.min(product.stock, quantity);
      await db.run(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, productId, cappedQty]
      );
    }

    const cart = await buildCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateCartItem(req, res) {
  try {
    const productId = Number(req.params.productId);
    const quantity = Number(req.body.quantity);
    if (Number.isNaN(quantity) || quantity < 1) {
      await db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, productId]);
    } else {
      const product = await db.get('SELECT stock FROM products WHERE id = ?', [productId]);
      if (!product) return res.status(404).json({ error: 'Laptop not found' });
      const capped = Math.min(product.stock, quantity);
      await db.run(
        'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
        [capped, req.user.id, productId]
      );
    }
    const cart = await buildCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function removeCartItem(req, res) {
  try {
    const productId = Number(req.params.productId);
    await db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, productId]);
    const cart = await buildCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function clearCart(req, res) {
  try {
    await db.run('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    res.json({ items: [], summary: { item_count: 0, original_total: 0, discount_total: 0, subtotal: 0, total: 0 } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function syncGuestCart(req, res) {
  try {
    const guestItems = Array.isArray(req.body.items) ? req.body.items : [];
    for (const item of guestItems) {
      const productId = Number(item.productId);
      const qty = Math.max(1, Number(item.quantity || 1));
      const product = await db.get('SELECT id, stock FROM products WHERE id = ?', [productId]);
      if (!product || product.stock <= 0) continue;

      const existing = await db.get(
        'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
        [req.user.id, productId]
      );
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + qty);
        await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing.id]);
      } else {
        await db.run(
          'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
          [req.user.id, productId, Math.min(product.stock, qty)]
        );
      }
    }
    const cart = await buildCartResponse(req.user.id);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  buildCartResponse,
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  syncGuestCart
};
