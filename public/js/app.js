const AB = {
  TOKEN_KEY: 'ab_user_token',
  USER_KEY: 'ab_user_data',
  ADMIN_TOKEN_KEY: 'ab_admin_token',
  GUEST_CART_KEY: 'ab_guest_cart',
  COMPARE_KEY: 'ab_compare_ids',
  RECENT_KEY: 'ab_recent_ids',
  wishlistIds: new Set(),

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  },

  getUser() {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setAuth(token, user) {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  },

  clearAuth() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.wishlistIds.clear();
  },

  async api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = options.admin ? localStorage.getItem(this.ADMIN_TOKEN_KEY) : this.getToken();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  },

  formatPrice(amount) {
    return '$' + Number(amount || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
  },

  toast(message, type = 'success') {
    let container = document.getElementById('ab-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'ab-toast-container';
      container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm';
      document.body.appendChild(container);
    }
    const colors = {
      success: 'bg-slate-900 text-white border-l-4 border-blue-500',
      error: 'bg-red-950 text-white border-l-4 border-red-500',
      info: 'bg-blue-950 text-white border-l-4 border-cyan-400'
    };
    const el = document.createElement('div');
    el.className = `${colors[type] || colors.success} px-4 py-3 rounded-lg shadow-xl text-sm font-medium flex items-center justify-between gap-3 ab-fade-in`;
    el.innerHTML = `<span>${this.escapeHtml(message)}</span><button class="text-slate-400 hover:text-white text-xs" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  },

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  // Guest Cart & Authenticated Cart
  getGuestCart() {
    try {
      return JSON.parse(localStorage.getItem(this.GUEST_CART_KEY) || '[]');
    } catch {
      return [];
    }
  },

  setGuestCart(items) {
    localStorage.setItem(this.GUEST_CART_KEY, JSON.stringify(items));
  },

  async syncGuestCartOnLogin() {
    const guest = this.getGuestCart();
    if (guest.length > 0 && this.getToken()) {
      await this.api('/api/cart/sync', {
        method: 'POST',
        body: JSON.stringify({ items: guest })
      });
      localStorage.removeItem(this.GUEST_CART_KEY);
    }
  },

  async addToCart(productId, quantity = 1, redirectToCheckout = false) {
    try {
      if (this.getToken()) {
        await this.api('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ productId, quantity })
        });
      } else {
        const cart = this.getGuestCart();
        const existing = cart.find((i) => i.productId === productId);
        if (existing) existing.quantity += quantity;
        else cart.push({ productId, quantity });
        this.setGuestCart(cart);
      }
      await this.refreshBadges();
      this.toast(redirectToCheckout ? 'Proceeding to checkout...' : 'Added laptop to cart');
      if (redirectToCheckout) {
        window.location.href = '/checkout.html';
      }
    } catch (err) {
      this.toast(err.message, 'error');
    }
  },

  // Compare
  getCompareIds() {
    try {
      return JSON.parse(localStorage.getItem(this.COMPARE_KEY) || '[]');
    } catch {
      return [];
    }
  },

  toggleCompare(productId) {
    let ids = this.getCompareIds();
    const id = Number(productId);
    if (ids.includes(id)) {
      ids = ids.filter((x) => x !== id);
      this.toast('Removed from comparison', 'info');
    } else {
      if (ids.length >= 4) {
        this.toast('You can compare up to 4 laptops at a time', 'error');
        return ids;
      }
      ids.push(id);
      this.toast('Added to laptop comparison');
    }
    localStorage.setItem(this.COMPARE_KEY, JSON.stringify(ids));
    this.refreshBadges();
    return ids;
  },

  // Recently viewed
  trackRecentlyViewed(productId) {
    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(this.RECENT_KEY) || '[]');
    } catch {}
    const id = Number(productId);
    ids = [id, ...ids.filter((x) => x !== id)].slice(0, 6);
    localStorage.setItem(this.RECENT_KEY, JSON.stringify(ids));
  },

  getRecentlyViewedIds() {
    try {
      return JSON.parse(localStorage.getItem(this.RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  },

  async loadWishlistIds() {
    if (!this.getToken()) return;
    try {
      const data = await this.api('/api/wishlist');
      this.wishlistIds = new Set((data.items || []).map((i) => i.id));
    } catch {}
  },

  async toggleWishlist(productId, btnEl = null) {
    if (!this.getToken()) {
      this.toast('Please log in to save laptops to your wishlist', 'info');
      setTimeout(() => { window.location.href = '/auth.html'; }, 900);
      return;
    }
    try {
      const data = await this.api('/api/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId })
      });
      this.wishlistIds = new Set(data.productIds || []);
      if (btnEl) {
        btnEl.classList.toggle('text-red-500', data.added);
        btnEl.classList.toggle('text-slate-400', !data.added);
      }
      this.toast(data.added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      this.toast(err.message, 'error');
    }
  },

  async refreshBadges() {
    const compareEl = document.getElementById('nav-compare-count');
    if (compareEl) {
      const c = this.getCompareIds().length;
      compareEl.textContent = c;
      compareEl.classList.toggle('hidden', c === 0);
    }

    const cartEl = document.getElementById('nav-cart-count');
    if (cartEl) {
      let count = 0;
      if (this.getToken()) {
        try {
          const data = await this.api('/api/cart');
          count = data.summary?.item_count || 0;
        } catch {}
      } else {
        count = this.getGuestCart().reduce((sum, i) => sum + Number(i.quantity || 1), 0);
      }
      cartEl.textContent = count;
      cartEl.classList.toggle('hidden', count === 0);
    }
  },

  renderProductCard(p) {
    const img = (p.images && p.images[0]) || '/images/laptops/ultrabook-front.svg';
    const inWish = this.wishlistIds.has(p.id);
    const inCompare = this.getCompareIds().includes(p.id);

    return `
      <div class="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col ab-card-hover group">
        <div class="relative bg-slate-950 aspect-[4/3] overflow-hidden">
          <a href="/product.html?id=${p.id}" class="block w-full h-full">
            <img src="${this.escapeHtml(img)}" alt="${this.escapeHtml(p.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy"/>
          </a>
          <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
            ${p.discount_percent > 0 ? `<span class="bg-blue-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow">-${p.discount_percent}%</span>` : ''}
            ${p.is_bestseller ? `<span class="bg-slate-900/90 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full border border-slate-700">Bestseller</span>` : ''}
          </div>
          <div class="absolute top-3 right-3 flex flex-col gap-2">
            <button onclick="AB.toggleWishlist(${p.id}, this)" title="Save to Wishlist" class="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition ${inWish ? 'text-red-500' : 'text-slate-400'}">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </button>
            <button onclick="AB.toggleCompare(${p.id}); this.classList.toggle('bg-blue-600'); this.classList.toggle('text-white');" title="Compare Laptop" class="w-8 h-8 rounded-full ${inCompare ? 'bg-blue-600 text-white' : 'bg-white/90 text-slate-700'} hover:bg-blue-600 hover:text-white flex items-center justify-center shadow transition text-xs font-bold">
              ⇄
            </button>
          </div>
        </div>
        <div class="p-5 flex-1 flex flex-col">
          <div class="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span class="font-semibold uppercase tracking-wider text-blue-600">${this.escapeHtml(p.brand_name)}</span>
            <span>${this.escapeHtml(p.category_name)}</span>
          </div>
          <a href="/product.html?id=${p.id}" class="font-display font-bold text-slate-900 text-lg leading-snug hover:text-blue-600 transition line-clamp-1">${this.escapeHtml(p.name)}</a>
          <p class="text-xs text-slate-500 mt-1 line-clamp-2">${this.escapeHtml(p.description)}</p>

          <div class="mt-3 grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <div class="truncate"><span class="font-semibold text-slate-800">CPU:</span> ${this.escapeHtml(p.processor.split('(')[0])}</div>
            <div class="truncate"><span class="font-semibold text-slate-800">RAM:</span> ${this.escapeHtml(p.ram)}</div>
            <div class="truncate"><span class="font-semibold text-slate-800">SSD:</span> ${this.escapeHtml(p.storage)}</div>
            <div class="truncate"><span class="font-semibold text-slate-800">Display:</span> ${this.escapeHtml(p.display_size)}</div>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="font-display font-extrabold text-xl text-slate-900">${this.formatPrice(p.price)}</span>
              ${p.original_price > p.price ? `<span class="text-xs text-slate-400 line-through ml-1.5">${this.formatPrice(p.original_price)}</span>` : ''}
            </div>
            <div class="flex items-center gap-1 text-xs font-semibold text-amber-500">
              ★ <span class="text-slate-700">${Number(p.rating_avg || 4.8).toFixed(1)}</span>
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2">
            <button onclick="AB.addToCart(${p.id}, 1, false)" class="px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-semibold text-xs hover:bg-slate-900 hover:text-white hover:border-slate-900 transition">
              Add to Cart
            </button>
            <button onclick="AB.addToCart(${p.id}, 1, true)" class="px-3 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 transition shadow-sm">
              Buy Now
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderNavbar(active = '') {
    const user = this.getUser();
    const links = [
      { name: 'Home', href: '/index.html', key: 'home' },
      { name: 'Shop', href: '/shop.html', key: 'shop' },
      { name: 'Categories', href: '/shop.html#categories', key: 'categories' },
      { name: 'Compare', href: '/compare.html', key: 'compare' },
      { name: 'About Us', href: '/about.html', key: 'about' },
      { name: 'Contact', href: '/contact.html', key: 'contact' }
    ];

    const navHtml = `
      <header class="sticky top-0 z-40 bg-slate-950/95 backdrop-blur border-b border-slate-800 text-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-16">
            <a href="/index.html" class="flex items-center gap-3 group">
              <div class="ab-logo-mark w-10 h-10 rounded-xl flex items-center justify-center border border-blue-500/40 shadow-lg shadow-blue-600/20">
                <span class="font-display font-extrabold text-lg text-white">AB</span>
              </div>
              <div class="leading-tight">
                <span class="font-display font-extrabold text-lg tracking-tight text-white">AB</span>
                <span class="hidden sm:block text-[10px] uppercase tracking-[0.18em] text-blue-400">Technology. Performance. Innovation.</span>
              </div>
            </a>

            <nav class="hidden md:flex items-center gap-6 text-sm font-medium">
              ${links.map((l) => `
                <a href="${l.href}" class="${active === l.key ? 'text-blue-400 font-semibold' : 'text-slate-300 hover:text-white'} transition">${l.name}</a>
              `).join('')}
            </nav>

            <div class="flex items-center gap-3">
              <a href="/compare.html" class="relative p-2 text-slate-300 hover:text-white transition" title="Compare Laptops">
                <span class="text-base font-bold">⇄</span>
                <span id="nav-compare-count" class="hidden absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">0</span>
              </a>
              <a href="/cart.html" class="relative p-2 text-slate-300 hover:text-white transition" title="Shopping Cart">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                <span id="nav-cart-count" class="hidden absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">0</span>
              </a>

              ${user ? `
                <a href="/profile.html" class="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold border border-slate-700 transition">
                  <span class="w-2 h-2 rounded-full bg-blue-500"></span>
                  ${this.escapeHtml(user.name.split(' ')[0])}
                </a>
              ` : `
                <a href="/auth.html" class="hidden sm:inline-flex px-3.5 py-1.5 rounded-xl border border-slate-700 text-xs font-semibold hover:bg-slate-800 transition">Login</a>
                <a href="/auth.html?mode=register" class="hidden sm:inline-flex px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold transition">Register</a>
              `}

              <button onclick="document.getElementById('ab-mobile-menu').classList.toggle('hidden')" class="md:hidden p-2 text-slate-300 hover:text-white">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div id="ab-mobile-menu" class="hidden md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-2 text-sm">
          ${links.map((l) => `<a href="${l.href}" class="block py-2 text-slate-300 hover:text-white">${l.name}</a>`).join('')}
          <div class="pt-2 border-t border-slate-800 flex gap-2">
            ${user
              ? `<a href="/profile.html" class="flex-1 text-center py-2 rounded-xl bg-blue-600 font-semibold">My Profile</a>`
              : `<a href="/auth.html" class="flex-1 text-center py-2 rounded-xl border border-slate-700">Login</a><a href="/auth.html?mode=register" class="flex-1 text-center py-2 rounded-xl bg-blue-600 font-semibold">Register</a>`}
          </div>
        </div>
      </header>
    `;
    const slot = document.getElementById('ab-navbar');
    if (slot) slot.innerHTML = navHtml;
  },

  renderFooter() {
    const footerHtml = `
      <footer class="bg-slate-950 text-slate-300 border-t border-slate-800 mt-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <div class="ab-logo-mark w-10 h-10 rounded-xl flex items-center justify-center border border-blue-500/40">
                <span class="font-display font-extrabold text-lg text-white">AB</span>
              </div>
              <div>
                <div class="font-display font-extrabold text-white text-lg">AB</div>
                <div class="text-[10px] uppercase tracking-widest text-blue-400">Technology. Performance. Innovation.</div>
              </div>
            </div>
            <p class="text-sm text-slate-400 leading-relaxed">Curated flagship laptops from the world's top engineering brands—backed by expert guidance and fast insured delivery.</p>
          </div>

          <div>
            <h4 class="font-display font-bold text-white mb-4 text-sm uppercase tracking-wider">Shop</h4>
            <ul class="space-y-2.5 text-sm">
              <li><a href="/shop.html?category=gaming-laptops" class="hover:text-blue-400 transition">Gaming Laptops</a></li>
              <li><a href="/shop.html?category=ultrabooks" class="hover:text-blue-400 transition">Ultrabooks</a></li>
              <li><a href="/shop.html?category=business-laptops" class="hover:text-blue-400 transition">Business Laptops</a></li>
              <li><a href="/shop.html?category=professional-laptops" class="hover:text-blue-400 transition">Professional Workstations</a></li>
              <li><a href="/compare.html" class="hover:text-blue-400 transition">Compare Laptops</a></li>
            </ul>
          </div>

          <div>
            <h4 class="font-display font-bold text-white mb-4 text-sm uppercase tracking-wider">Company</h4>
            <ul class="space-y-2.5 text-sm">
              <li><a href="/about.html" class="hover:text-blue-400 transition">About AB</a></li>
              <li><a href="/contact.html" class="hover:text-blue-400 transition">Contact Support</a></li>
              <li><a href="/privacy.html" class="hover:text-blue-400 transition">Privacy Policy</a></li>
              <li><a href="/terms.html" class="hover:text-blue-400 transition">Terms & Conditions</a></li>
              <li><a href="/admin.html" class="hover:text-blue-400 transition">Admin Portal</a></li>
            </ul>
          </div>

          <div>
            <h4 class="font-display font-bold text-white mb-4 text-sm uppercase tracking-wider">Support</h4>
            <p class="text-sm text-slate-400 mb-2">Email: support@ab-laptops.com</p>
            <p class="text-sm text-slate-400 mb-4">Mon–Sat: 9:00 AM – 8:00 PM</p>
            <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-blue-400">
              <span>✓</span> Verified Official Hardware Partner
            </div>
          </div>
        </div>
        <div class="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
          © ${new Date().getFullYear()} AB — Technology. Performance. Innovation. All rights reserved.
        </div>
      </footer>
    `;
    const slot = document.getElementById('ab-footer');
    if (slot) slot.innerHTML = footerHtml;
  },

  async initLayout(activeNav = '') {
    this.renderNavbar(activeNav);
    this.renderFooter();
    await this.loadWishlistIds();
    await this.refreshBadges();
  }
};
