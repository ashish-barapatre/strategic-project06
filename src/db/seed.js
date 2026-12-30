const bcrypt = require('bcryptjs');
const db = require('./index');
const env = require('../config/env');

const CATEGORIES = [
  { name: 'Gaming Laptops', slug: 'gaming-laptops', description: 'High-refresh displays and dedicated RTX graphics for competitive gaming.', icon: 'gamepad' },
  { name: 'Business Laptops', slug: 'business-laptops', description: 'Enterprise security, durability, and all-day battery life.', icon: 'briefcase' },
  { name: 'Student Laptops', slug: 'student-laptops', description: 'Lightweight, reliable, and value-packed for campus and study.', icon: 'graduation-cap' },
  { name: 'Ultrabooks', slug: 'ultrabooks', description: 'Razor-thin aluminum chassis with featherweight portability.', icon: 'feather' },
  { name: 'Professional Laptops', slug: 'professional-laptops', description: 'Workstation-grade CPUs and color-accurate displays for creators.', icon: 'cpu' },
  { name: 'Budget Laptops', slug: 'budget-laptops', description: 'Everyday performance and dependability at an accessible price.', icon: 'tag' }
];

const BRANDS = [
  { name: 'HP', slug: 'hp', description: 'Spectre, Envy, Pavilion & OMEN performance systems.' },
  { name: 'Dell', slug: 'dell', description: 'XPS, Latitude, Inspiron & Alienware engineering.' },
  { name: 'Lenovo', slug: 'lenovo', description: 'ThinkPad, Yoga, IdeaPad & Legion precision.' },
  { name: 'ASUS', slug: 'asus', description: 'ROG, Zenbook, ProArt & Vivobook innovation.' },
  { name: 'Acer', slug: 'acer', description: 'Predator, Swift, Aspire & Nitro versatility.' },
  { name: 'MSI', slug: 'msi', description: 'Raider, Stealth, Prestige & Creator powerhouses.' },
  { name: 'Apple', slug: 'apple', description: 'MacBook Air & MacBook Pro with Apple Silicon.' }
];

const PRODUCTS = [
  {
    name: 'ASUS ROG Strix G16',
    model_number: 'G614JV-AS73',
    slug: 'asus-rog-strix-g16',
    brand: 'ASUS',
    category: 'Gaming Laptops',
    price: 1399,
    original_price: 1599,
    processor: 'Intel Core i7-13650HX (14-Core, up to 4.9GHz)',
    ram: '16GB DDR5',
    storage: '1TB PCIe 4.0 NVMe SSD',
    graphics: 'NVIDIA GeForce RTX 4060 8GB',
    display_size: '16-inch',
    display_resolution: '1920 x 1200 (FHD+ 165Hz, 100% sRGB)',
    battery: '90Wh 4-Cell Li-ion (Up to 8 hrs)',
    os: 'Windows 11 Home',
    warranty: '2 Years Onsite + Accidental Damage',
    stock: 18,
    is_featured: 1,
    is_bestseller: 1,
    images: ['/images/laptops/gaming-front.svg', '/images/laptops/gaming-angle.svg', '/images/laptops/gaming-side.svg'],
    description: 'Built for high-FPS esports and AAA titles, the ROG Strix G16 pairs a 13th Gen HX processor with Tri-Fan cooling and a 165Hz Nebula-grade display.'
  },
  {
    name: 'Apple MacBook Pro 14 M3 Pro',
    model_number: 'MRX33LL/A',
    slug: 'apple-macbook-pro-14-m3-pro',
    brand: 'Apple',
    category: 'Professional Laptops',
    price: 1899,
    original_price: 1999,
    processor: 'Apple M3 Pro (11-Core CPU, 14-Core GPU)',
    ram: '18GB Unified Memory',
    storage: '512GB NVMe SSD',
    graphics: 'Apple 14-Core Integrated GPU',
    display_size: '14.2-inch',
    display_resolution: '3024 x 1964 Liquid Retina XDR (120Hz)',
    battery: '72.4Wh (Up to 18 hrs video playback)',
    os: 'macOS Sonoma',
    warranty: '1 Year Apple Limited Warranty',
    stock: 14,
    is_featured: 1,
    is_bestseller: 1,
    images: ['/images/laptops/pro-front.svg', '/images/laptops/pro-angle.svg', '/images/laptops/pro-side.svg'],
    description: 'Engineered for 4K video editing, 3D rendering, and software compilation with silent thermal efficiency and an XDR mini-LED display.'
  },
  {
    name: 'Dell XPS 13 Plus',
    model_number: 'XPS9320-7894',
    slug: 'dell-xps-13-plus',
    brand: 'Dell',
    category: 'Ultrabooks',
    price: 1249,
    original_price: 1449,
    processor: 'Intel Core i7-1360P (12-Core, up to 5.0GHz)',
    ram: '16GB LPDDR5',
    storage: '512GB PCIe 4.0 SSD',
    graphics: 'Intel Iris Xe Graphics',
    display_size: '13.4-inch',
    display_resolution: '3456 x 2160 OLED Touch (60Hz, 400 nits)',
    battery: '55Wh (Up to 13 hrs)',
    os: 'Windows 11 Pro',
    warranty: '1 Year Dell Premium Support',
    stock: 22,
    is_featured: 1,
    is_bestseller: 0,
    images: ['/images/laptops/ultrabook-front.svg', '/images/laptops/ultrabook-angle.svg', '/images/laptops/ultrabook-side.svg'],
    description: 'CNC-machined aluminum minimalism with a zero-lattice keyboard, invisible haptic trackpad, and edge-to-edge InfinityEdge OLED display.'
  },
  {
    name: 'Lenovo ThinkPad X1 Carbon Gen 11',
    model_number: '21HM002GUS',
    slug: 'lenovo-thinkpad-x1-carbon-g11',
    brand: 'Lenovo',
    category: 'Business Laptops',
    price: 1499,
    original_price: 1749,
    processor: 'Intel Core i7-1355U vPro (10-Core)',
    ram: '16GB LPDDR5',
    storage: '1TB PCIe Gen 4 SSD',
    graphics: 'Intel Iris Xe Graphics',
    display_size: '14-inch',
    display_resolution: '1920 x 1200 IPS Anti-Glare (400 nits)',
    battery: '57Wh Rapid Charge (Up to 15 hrs)',
    os: 'Windows 11 Pro',
    warranty: '3 Years Premier Onsite Support',
    stock: 16,
    is_featured: 1,
    is_bestseller: 1,
    images: ['/images/laptops/business-front.svg', '/images/laptops/business-angle.svg', '/images/laptops/business-side.svg'],
    description: 'MIL-STD-810H tested carbon-fiber flagship weighing just 2.48 lbs, featuring legendary ThinkPad ergonomics and hardware-level vPro security.'
  },
  {
    name: 'HP Spectre x360 14',
    model_number: '14-ef2013dx',
    slug: 'hp-spectre-x360-14',
    brand: 'HP',
    category: 'Ultrabooks',
    price: 1329,
    original_price: 1529,
    processor: 'Intel Core Ultra 7 155H (16-Core)',
    ram: '16GB LPDDR5x',
    storage: '1TB PCIe NVMe SSD',
    graphics: 'Intel Arc Graphics',
    display_size: '14-inch',
    display_resolution: '2880 x 1800 2.8K OLED Touch (120Hz)',
    battery: '68Wh (Up to 14 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year HP Care Pack',
    stock: 12,
    is_featured: 0,
    is_bestseller: 1,
    images: ['/images/laptops/ultrabook-front.svg', '/images/laptops/ultrabook-angle.svg', '/images/laptops/ultrabook-side.svg'],
    description: 'Convertible 2-in-1 craftsmanship with a 360-degree hinge, 9MP AI webcam, and stunning 2.8K IMAX Enhanced OLED touchscreen.'
  },
  {
    name: 'MSI Stealth 16 Studio',
    model_number: 'A13VF-037US',
    slug: 'msi-stealth-16-studio',
    brand: 'MSI',
    category: 'Gaming Laptops',
    price: 1649,
    original_price: 1899,
    processor: 'Intel Core i7-13700H (14-Core)',
    ram: '32GB DDR5',
    storage: '1TB NVMe PCIe Gen4 SSD',
    graphics: 'NVIDIA GeForce RTX 4070 8GB',
    display_size: '16-inch',
    display_resolution: '2560 x 1600 QHD+ (240Hz, 100% DCI-P3)',
    battery: '99.9Wh Flight-Max Battery (Up to 9 hrs)',
    os: 'Windows 11 Pro',
    warranty: '2 Years Manufacturer Warranty',
    stock: 9,
    is_featured: 1,
    is_bestseller: 0,
    images: ['/images/laptops/gaming-front.svg', '/images/laptops/gaming-angle.svg', '/images/laptops/gaming-side.svg'],
    description: 'Magnesium-aluminum alloy chassis under 0.78 inches thick, packing RTX 4070 studio & gaming power with a 240Hz QHD+ panel.'
  },
  {
    name: 'Apple MacBook Air 13 M3',
    model_number: 'MRXN3LL/A',
    slug: 'apple-macbook-air-13-m3',
    brand: 'Apple',
    category: 'Student Laptops',
    price: 1049,
    original_price: 1199,
    processor: 'Apple M3 (8-Core CPU, 10-Core GPU)',
    ram: '16GB Unified Memory',
    storage: '512GB SSD',
    graphics: 'Apple 10-Core Integrated GPU',
    display_size: '13.6-inch',
    display_resolution: '2560 x 1664 Liquid Retina (500 nits)',
    battery: '52.6Wh (Up to 18 hrs)',
    os: 'macOS Sonoma',
    warranty: '1 Year Apple Limited Warranty',
    stock: 30,
    is_featured: 1,
    is_bestseller: 1,
    images: ['/images/laptops/ultrabook-front.svg', '/images/laptops/ultrabook-angle.svg', '/images/laptops/ultrabook-side.svg'],
    description: 'Fanless, whisper-quiet portability with all-day battery life—built for university lectures, coding, and creative projects.'
  },
  {
    name: 'Acer Swift Go 14',
    model_number: 'SFG14-72-72YK',
    slug: 'acer-swift-go-14',
    brand: 'Acer',
    category: 'Student Laptops',
    price: 799,
    original_price: 949,
    processor: 'Intel Core Ultra 7 155H (16-Core)',
    ram: '16GB LPDDR5x',
    storage: '512GB PCIe Gen 4 SSD',
    graphics: 'Intel Arc Graphics',
    display_size: '14-inch',
    display_resolution: '2880 x 1800 OLED (90Hz, 100% DCI-P3)',
    battery: '65Wh (Up to 12.5 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year International Travelers Warranty',
    stock: 25,
    is_featured: 0,
    is_bestseller: 1,
    images: ['/images/laptops/student-front.svg', '/images/laptops/student-angle.svg', '/images/laptops/student-side.svg'],
    description: 'High-resolution OLED clarity meets Intel Core Ultra AI acceleration in a sub-3 lb student-friendly package.'
  },
  {
    name: 'HP Pavilion 15 Essential',
    model_number: '15-eg3097nr',
    slug: 'hp-pavilion-15-essential',
    brand: 'HP',
    category: 'Budget Laptops',
    price: 549,
    original_price: 679,
    processor: 'Intel Core i5-1335U (10-Core)',
    ram: '8GB DDR4',
    storage: '512GB PCIe NVMe SSD',
    graphics: 'Intel Iris Xe Graphics',
    display_size: '15.6-inch',
    display_resolution: '1920 x 1080 FHD IPS Micro-Edge',
    battery: '41Wh (Up to 8.5 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year Standard Warranty',
    stock: 40,
    is_featured: 0,
    is_bestseller: 1,
    images: ['/images/laptops/budget-front.svg', '/images/laptops/budget-angle.svg', '/images/laptops/budget-side.svg'],
    description: 'Reliable everyday multitasking, crisp Full HD IPS screen, and fast SSD storage at an unbeatable value.'
  },
  {
    name: 'Acer Aspire 5 Slim',
    model_number: 'A515-58M-54LG',
    slug: 'acer-aspire-5-slim',
    brand: 'Acer',
    category: 'Budget Laptops',
    price: 499,
    original_price: 599,
    processor: 'AMD Ryzen 5 7530U (6-Core)',
    ram: '16GB DDR4',
    storage: '512GB NVMe SSD',
    graphics: 'AMD Radeon Graphics',
    display_size: '15.6-inch',
    display_resolution: '1920 x 1080 FHD IPS',
    battery: '50Wh (Up to 10 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year Limited Warranty',
    stock: 35,
    is_featured: 0,
    is_bestseller: 0,
    images: ['/images/laptops/budget-front.svg', '/images/laptops/budget-angle.svg', '/images/laptops/budget-side.svg'],
    description: '16GB RAM out of the box with Ryzen efficiency for smooth spreadsheets, browsing, and remote coursework.'
  },
  {
    name: 'Dell Precision 5680 Workstation',
    model_number: 'PREC5680-9000',
    slug: 'dell-precision-5680-workstation',
    brand: 'Dell',
    category: 'Professional Laptops',
    price: 2299,
    original_price: 2599,
    processor: 'Intel Core i9-13900H vPro (14-Core)',
    ram: '32GB LPDDR5',
    storage: '1TB PCIe Gen 4 SSD',
    graphics: 'NVIDIA RTX 2000 Ada 8GB',
    display_size: '16-inch',
    display_resolution: '3840 x 2400 UHD+ OLED Touch (100% DCI-P3)',
    battery: '99.5Wh (Up to 11 hrs)',
    os: 'Windows 11 Pro',
    warranty: '3 Years ProSupport Plus',
    stock: 7,
    is_featured: 1,
    is_bestseller: 0,
    images: ['/images/laptops/pro-front.svg', '/images/laptops/pro-angle.svg', '/images/laptops/pro-side.svg'],
    description: 'ISV-certified mobile workstation for CAD, AI modeling, and color-critical post-production.'
  },
  {
    name: 'Lenovo Legion Pro 5i',
    model_number: '82WK0069US',
    slug: 'lenovo-legion-pro-5i',
    brand: 'Lenovo',
    category: 'Gaming Laptops',
    price: 1479,
    original_price: 1699,
    processor: 'Intel Core i7-13700HX (16-Core)',
    ram: '16GB DDR5',
    storage: '1TB PCIe Gen 4 SSD',
    graphics: 'NVIDIA GeForce RTX 4070 8GB',
    display_size: '16-inch',
    display_resolution: '2560 x 1600 WQXGA (240Hz, 500 nits)',
    battery: '80Wh Super Rapid Charge (Up to 7 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year Legion Ultimate Support',
    stock: 15,
    is_featured: 0,
    is_bestseller: 1,
    images: ['/images/laptops/gaming-front.svg', '/images/laptops/gaming-angle.svg', '/images/laptops/gaming-side.svg'],
    description: 'AI-tuned Legion ColdFront 5.0 thermals unleash full-wattage RTX 4070 frame rates on a 500-nit 240Hz display.'
  },
  {
    name: 'HP EliteBook 840 G10',
    model_number: '823B7UT#ABA',
    slug: 'hp-elitebook-840-g10',
    brand: 'HP',
    category: 'Business Laptops',
    price: 1189,
    original_price: 1399,
    processor: 'Intel Core i5-1345U vPro (10-Core)',
    ram: '16GB DDR5',
    storage: '512GB PCIe NVMe SSD',
    graphics: 'Intel Iris Xe Graphics',
    display_size: '14-inch',
    display_resolution: '1920 x 1200 IPS Anti-Glare (400 nits)',
    battery: '51Wh Long Life (Up to 14 hrs)',
    os: 'Windows 11 Pro',
    warranty: '3 Years HP Wolf Security & Onsite',
    stock: 20,
    is_featured: 0,
    is_bestseller: 0,
    images: ['/images/laptops/business-front.svg', '/images/laptops/business-angle.svg', '/images/laptops/business-side.svg'],
    description: 'Enterprise-ready security with HP Sure View, spill-resistant keyboard, and dual-fan quiet acoustics.'
  },
  {
    name: 'ASUS Zenbook 14 OLED',
    model_number: 'UX3405MA-DS71',
    slug: 'asus-zenbook-14-oled',
    brand: 'ASUS',
    category: 'Ultrabooks',
    price: 999,
    original_price: 1149,
    processor: 'Intel Core Ultra 7 155H (16-Core)',
    ram: '16GB LPDDR5x',
    storage: '1TB PCIe 4.0 SSD',
    graphics: 'Intel Arc Graphics',
    display_size: '14-inch',
    display_resolution: '2880 x 1800 3K OLED (120Hz)',
    battery: '75Wh (Up to 15 hrs)',
    os: 'Windows 11 Home',
    warranty: '1 Year ASUS Perfect Warranty',
    stock: 19,
    is_featured: 1,
    is_bestseller: 0,
    images: ['/images/laptops/ultrabook-front.svg', '/images/laptops/ultrabook-angle.svg', '/images/laptops/ultrabook-side.svg'],
    description: 'Ultra-thin 2.82 lb metallic body with a 75Wh battery and 120Hz Lumina OLED display.'
  }
];

let seeded = false;

async function ensureSeeded() {
  if (seeded) return;

  // 1. Seed default admin
  const existingAdmin = await db.get('SELECT id FROM admins WHERE email = ?', [env.adminEmail]);
  if (!existingAdmin) {
    const adminHash = await bcrypt.hash(env.adminPassword, 10);
    await db.run(
      'INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['AB Administrator', env.adminEmail, adminHash, 'superadmin']
    );
  }

  // 2. Seed demo customer
  let demoUser = await db.get('SELECT id FROM users WHERE email = ?', ['alex@ab-laptops.com']);
  if (!demoUser) {
    const userHash = await bcrypt.hash('Customer@123', 10);
    const res = await db.run(
      'INSERT INTO users (name, email, password_hash, phone) VALUES (?, ?, ?, ?)',
      ['Alex Morgan', 'alex@ab-laptops.com', userHash, '+1-555-0192']
    );
    demoUser = { id: res.lastID };
  }

  // 3. Seed categories
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    let row = await db.get('SELECT id FROM categories WHERE slug = ?', [cat.slug]);
    if (!row) {
      const res = await db.run(
        'INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)',
        [cat.name, cat.slug, cat.description, cat.icon]
      );
      row = { id: res.lastID };
    }
    categoryMap[cat.name] = row.id;
  }

  // 4. Seed brands
  const brandMap = {};
  for (const b of BRANDS) {
    let row = await db.get('SELECT id FROM brands WHERE slug = ?', [b.slug]);
    if (!row) {
      const res = await db.run(
        'INSERT INTO brands (name, slug, logo_url, description) VALUES (?, ?, ?, ?)',
        [b.name, b.slug, `/images/brands/${b.slug}.svg`, b.description]
      );
      row = { id: res.lastID };
    }
    brandMap[b.name] = row.id;
  }

  // 5. Seed products if empty
  const countRow = await db.get('SELECT COUNT(*) as cnt FROM products');
  if (Number(countRow.cnt) === 0) {
    for (const p of PRODUCTS) {
      const discount = p.original_price > p.price
        ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
        : 0;
      const prodRes = await db.run(
        `INSERT INTO products (
          name, model_number, slug, brand_id, category_id,
          price, original_price, discount_percent,
          processor, ram, storage, graphics,
          display_size, display_resolution, battery, os, warranty,
          stock, description, images, is_featured, is_bestseller,
          rating_avg, rating_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.name, p.model_number, p.slug,
          brandMap[p.brand], categoryMap[p.category],
          p.price, p.original_price, discount,
          p.processor, p.ram, p.storage, p.graphics,
          p.display_size, p.display_resolution, p.battery, p.os, p.warranty,
          p.stock, p.description, JSON.stringify(p.images),
          p.is_featured, p.is_bestseller,
          4.8, 2
        ]
      );

      if (demoUser && prodRes.lastID) {
        await db.run(
          'INSERT INTO reviews (product_id, user_id, reviewer_name, rating, comment) VALUES (?, ?, ?, ?, ?)',
          [prodRes.lastID, demoUser.id, 'Alex Morgan', 5, `Exceptional build quality and speed on the ${p.name}. Exceeded expectations for daily workloads.`]
        );
        await db.run(
          'INSERT INTO reviews (product_id, user_id, reviewer_name, rating, comment) VALUES (?, ?, ?, ?, ?)',
          [prodRes.lastID, demoUser.id, 'Priya Sharma', 5, `Fast delivery from AB and crisp display. Great value with ${p.ram} and ${p.storage}.`]
        );
      }
    }
  }

  seeded = true;
}

module.exports = { ensureSeeded };
