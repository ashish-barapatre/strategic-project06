const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./src/config/env');
const { initSchema } = require('./src/db/schema');
const { ensureSeeded } = require('./src/db/seed');

const authRoutes = require('./src/routes/authRoutes');
const productRoutes = require('./src/routes/productRoutes');
const cartRoutes = require('./src/routes/cartRoutes');
const wishlistRoutes = require('./src/routes/wishlistRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const miscRoutes = require('./src/routes/miscRoutes');

const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

let dbReadyPromise = null;
function ensureDatabaseReady() {
  if (!dbReadyPromise) {
    dbReadyPromise = (async () => {
      await initSchema();
      await ensureSeeded();
    })();
  }
  return dbReadyPromise;
}

app.use(async (_req, _res, next) => {
  try {
    await ensureDatabaseReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'AB', slogan: 'Technology. Performance. Innovation.' });
});

app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', miscRoutes);

app.use(express.static(path.join(__dirname, 'public')));

// Fallback for clean URLs without .html
app.get('/:page', (req, res, next) => {
  if (req.params.page.startsWith('api')) return next();
  const candidate = path.join(__dirname, 'public', `${req.params.page}.html`);
  res.sendFile(candidate, (err) => {
    if (err) next();
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

if (require.main === module) {
  ensureDatabaseReady()
    .then(() => {
      app.listen(env.port, () => {
        console.log(`AB Laptop Store running at http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize database:', err);
      process.exit(1);
    });
}

module.exports = app;
