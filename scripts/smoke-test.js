const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');
const { initSchema } = require('../src/db/schema');
const { ensureSeeded } = require('../src/db/seed');

async function run() {
  await initSchema();
  await ensureSeeded();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  async function req(path, opts = {}) {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        ...(opts.headers || {})
      }
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  }

  try {
    // 1. Health & Catalog
    const health = await req('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.brand, 'AB');

    const prods = await req('/api/products');
    assert.equal(prods.status, 200);
    assert.ok(prods.json.products.length >= 14, 'Expected at least 14 seeded laptops');

    const cats = await req('/api/categories');
    assert.equal(cats.status, 200);
    assert.equal(cats.json.categories.length, 6);

    const brands = await req('/api/brands');
    assert.equal(brands.status, 200);
    assert.equal(brands.json.brands.length, 7);

    // 2. Register & Login User
    const email = `test_${Date.now()}@example.com`;
    const reg = await req('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Test Buyer', email, password: 'Password123', phone: '555-1234' })
    });
    assert.equal(reg.status, 201);
    const userToken = reg.json.token;
    assert.ok(userToken);

    const authHeaders = { Authorization: `Bearer ${userToken}` };

    // 3. Cart + Wishlist + Order + Cancel
    const firstProdId = prods.json.products[0].id;
    const addCart = await req('/api/cart', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ productId: firstProdId, quantity: 1 })
    });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.json.summary.item_count, 1);

    const wish = await req('/api/wishlist/toggle', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ productId: firstProdId })
    });
    assert.equal(wish.status, 200);
    assert.equal(wish.json.added, true);

    const order = await req('/api/orders', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        customer_name: 'Test Buyer',
        email,
        phone: '555-1234',
        shipping_address: '123 Tech Way, Silicon Valley',
        payment_method: 'COD'
      })
    });
    assert.equal(order.status, 201);
    assert.ok(order.json.order.order_code.startsWith('AB-'));

    const cancel = await req(`/api/orders/${order.json.order.id}/cancel`, {
      method: 'POST',
      headers: authHeaders
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.json.order.order_status, 'Cancelled');

    // 4. Admin Auth Protection & Login
    const unauthAdmin = await req('/api/admin/stats');
    assert.equal(unauthAdmin.status, 401);

    const userAsAdmin = await req('/api/admin/stats', { headers: authHeaders });
    assert.equal(userAsAdmin.status, 403);

    const admLogin = await req('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin@123' })
    });
    assert.equal(admLogin.status, 200);
    const admHeaders = { Authorization: `Bearer ${admLogin.json.token}` };

    const stats = await req('/api/admin/stats', { headers: admHeaders });
    assert.equal(stats.status, 200);
    assert.ok(stats.json.stats.total_products >= 14);

    // 5. Static HTML pages
    for (const page of ['/index.html', '/shop.html', '/product.html', '/compare.html', '/cart.html', '/checkout.html', '/auth.html', '/profile.html', '/admin.html', '/about.html', '/contact.html']) {
      const r = await req(page);
      assert.equal(r.status, 200, `Expected 200 for ${page}`);
      assert.ok(r.text.includes('AB'), `Expected AB branding in ${page}`);
    }

    console.log('ALL SMOKE TESTS PASSED SUCCESSFULLY!');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
