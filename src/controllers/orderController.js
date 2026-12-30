const db = require('../db');

function generateOrderCode() {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  const ts = Date.now().toString().slice(-4);
  return `AB-${ts}${rand}`;
}

async function createOrder(req, res) {
  try {
    const {
      customer_name,
      email,
      phone,
      shipping_address,
      payment_method = 'COD',
      direct_items = null
    } = req.body;

    if (!customer_name || !email || !phone || !shipping_address) {
      return res.status(400).json({ error: 'Customer name, email, phone, and shipping address are required' });
    }
    if (!['COD', 'ONLINE'].includes(payment_method)) {
      return res.status(400).json({ error: 'Unsupported payment method' });
    }

    let orderSourceItems = [];
    if (Array.isArray(direct_items) && direct_items.length > 0) {
      for (const item of direct_items) {
        const prod = await db.get('SELECT * FROM products WHERE id = ?', [Number(item.productId)]);
        if (!prod) return res.status(404).json({ error: 'One or more products not found' });
        orderSourceItems.push({ product: prod, quantity: Math.max(1, Number(item.quantity || 1)) });
      }
    } else {
      const cartRows = await db.query(
        `SELECT ci.quantity, p.*
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.user_id = ?`,
        [req.user.id]
      );
      orderSourceItems = cartRows.map((r) => ({ product: r, quantity: Number(r.quantity) }));
    }

    if (orderSourceItems.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    let subtotal = 0;
    let originalTotal = 0;

    for (const entry of orderSourceItems) {
      if (entry.product.stock < entry.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${entry.product.name} (available: ${entry.product.stock})`
        });
      }
      subtotal += Number(entry.product.price) * entry.quantity;
      originalTotal += Number(entry.product.original_price) * entry.quantity;
    }

    const discountTotal = Math.max(0, originalTotal - subtotal);
    const orderCode = generateOrderCode();
    const paymentStatus = payment_method === 'ONLINE' ? 'Awaiting Gateway (Ready)' : 'Pending (COD)';

    const orderRes = await db.run(
      `INSERT INTO orders (
        order_code, user_id, customer_name, email, phone, shipping_address,
        payment_method, payment_status, order_status, subtotal, discount_total, total_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderCode, req.user.id, customer_name.trim(), email.trim(), phone.trim(),
        shipping_address.trim(), payment_method, paymentStatus, 'Placed',
        Number(subtotal.toFixed(2)), Number(discountTotal.toFixed(2)), Number(subtotal.toFixed(2))
      ]
    );

    const orderId = orderRes.lastID;

    for (const entry of orderSourceItems) {
      let firstImage = '/images/laptops/ultrabook-front.svg';
      try {
        const imgs = typeof entry.product.images === 'string' ? JSON.parse(entry.product.images) : entry.product.images;
        if (Array.isArray(imgs) && imgs[0]) firstImage = imgs[0];
      } catch {}

      const lineTotal = Number(entry.product.price) * entry.quantity;
      await db.run(
        `INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, entry.product.id, entry.product.name, firstImage, entry.product.price, entry.quantity, lineTotal]
      );

      await db.run(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [entry.quantity, entry.product.id]
      );
    }

    if (!Array.isArray(direct_items) || direct_items.length === 0) {
      await db.run('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    }

    const order = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    const items = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

    res.status(201).json({
      order: { ...order, items },
      payment_gateway_ready: payment_method === 'ONLINE'
        ? { provider: 'Stripe / Razorpay Adapter Ready', order_code: orderCode, amount: order.total_amount }
        : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listMyOrders(req, res) {
  try {
    const orders = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    );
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

async function getMyOrder(req, res) {
  try {
    const param = req.params.id;
    const isNum = /^\d+$/.test(param);
    const order = await db.get(
      `SELECT * FROM orders WHERE ${isNum ? 'id = ?' : 'order_code = ?'} AND user_id = ?`,
      [isNum ? Number(param) : param, req.user.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const items = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    res.json({ order: { ...order, items } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function cancelOrder(req, res) {
  try {
    const orderId = Number(req.params.id);
    const order = await db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [orderId, req.user.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    if (!['Placed', 'Processing'].includes(order.order_status)) {
      return res.status(400).json({
        error: `Order cannot be cancelled once it is ${order.order_status}`
      });
    }

    await db.run("UPDATE orders SET order_status = 'Cancelled' WHERE id = ?", [orderId]);
    const items = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    for (const item of items) {
      if (item.product_id) {
        await db.run('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.product_id]);
      }
    }

    const updated = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    res.json({ order: { ...updated, items } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createOrder,
  listMyOrders,
  getMyOrder,
  cancelOrder
};
