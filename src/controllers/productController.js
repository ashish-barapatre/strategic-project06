const db = require('../db');

function hydrateProduct(row) {
  if (!row) return null;
  let images = [];
  try {
    images = typeof row.images === 'string' ? JSON.parse(row.images) : (row.images || []);
  } catch {
    images = [];
  }
  return {
    ...row,
    images,
    is_featured: Boolean(row.is_featured),
    is_bestseller: Boolean(row.is_bestseller)
  };
}

async function listProducts(req, res) {
  try {
    const {
      search = '',
      brand = '',
      category = '',
      ram = '',
      storage = '',
      processor = '',
      minPrice = '',
      maxPrice = '',
      featured = '',
      bestseller = '',
      sort = 'newest'
    } = req.query;

    const conditions = ['1=1'];
    const params = [];

    if (search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.model_number) LIKE ? OR LOWER(p.processor) LIKE ? OR LOWER(b.name) LIKE ? OR LOWER(c.name) LIKE ?)');
      params.push(term, term, term, term, term);
    }
    if (brand.trim()) {
      conditions.push('LOWER(b.slug) = ? OR LOWER(b.name) = ?');
      params.push(brand.trim().toLowerCase(), brand.trim().toLowerCase());
      // wrap OR properly
      conditions[conditions.length - 1] = `(${conditions[conditions.length - 1]})`;
    }
    if (category.trim()) {
      conditions.push('(LOWER(c.slug) = ? OR LOWER(c.name) = ?)');
      params.push(category.trim().toLowerCase(), category.trim().toLowerCase());
    }
    if (ram.trim()) {
      conditions.push('LOWER(p.ram) LIKE ?');
      params.push(`%${ram.trim().toLowerCase()}%`);
    }
    if (storage.trim()) {
      conditions.push('LOWER(p.storage) LIKE ?');
      params.push(`%${storage.trim().toLowerCase()}%`);
    }
    if (processor.trim()) {
      conditions.push('LOWER(p.processor) LIKE ?');
      params.push(`%${processor.trim().toLowerCase()}%`);
    }
    if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      conditions.push('p.price >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      conditions.push('p.price <= ?');
      params.push(Number(maxPrice));
    }
    if (featured === 'true' || featured === '1') {
      conditions.push('p.is_featured = 1');
    }
    if (bestseller === 'true' || bestseller === '1') {
      conditions.push('p.is_bestseller = 1');
    }

    let orderBy = 'p.id DESC';
    if (sort === 'price_asc') orderBy = 'p.price ASC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC';
    else if (sort === 'rating') orderBy = 'p.rating_avg DESC, p.rating_count DESC';
    else if (sort === 'discount') orderBy = 'p.discount_percent DESC';

    const sql = `
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug,
             c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN brands b ON p.brand_id = b.id
      JOIN categories c ON p.category_id = c.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `;
    const rows = await db.query(sql, params);
    res.json({ products: rows.map(hydrateProduct) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getProduct(req, res) {
  try {
    const idOrSlug = req.params.id;
    const isNum = /^\d+$/.test(idOrSlug);
    const row = await db.get(
      `SELECT p.*, b.name AS brand_name, b.slug AS brand_slug,
              c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       JOIN categories c ON p.category_id = c.id
       WHERE ${isNum ? 'p.id = ?' : 'p.slug = ?'}`,
      [isNum ? Number(idOrSlug) : idOrSlug]
    );
    if (!row) {
      return res.status(404).json({ error: 'Laptop not found' });
    }

    const reviews = await db.query(
      'SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC',
      [row.id]
    );

    const relatedRows = await db.query(
      `SELECT p.*, b.name AS brand_name, b.slug AS brand_slug,
              c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       JOIN categories c ON p.category_id = c.id
       WHERE (p.category_id = ? OR p.brand_id = ?) AND p.id != ?
       ORDER BY p.is_bestseller DESC, p.rating_avg DESC
       LIMIT 4`,
      [row.category_id, row.brand_id, row.id]
    );

    res.json({
      product: hydrateProduct(row),
      reviews,
      related: relatedRows.map(hydrateProduct)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listCategories(_req, res) {
  try {
    const categories = await db.query(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    );
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listBrands(_req, res) {
  try {
    const brands = await db.query(
      `SELECT b.*, COUNT(p.id) AS product_count
       FROM brands b
       LEFT JOIN products p ON p.brand_id = b.id
       GROUP BY b.id
       ORDER BY b.id ASC`
    );
    res.json({ brands });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  hydrateProduct,
  listProducts,
  getProduct,
  listCategories,
  listBrands
};
