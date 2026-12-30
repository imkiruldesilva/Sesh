/**
 * SESH ONLINE — Storefront, Customizer Atelier, Cart & WhatsApp Order Controller
 */
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    products: [],
    reviews: [],
    cart: [],
    activeCategory: 'All',
    searchQuery: '',
    sortBy: 'featured',
    cardSelections: {}, // { [productId]: { size, colorName } }
    reviewSlide: 0,
    custom: {
      shirtType: 'Oversized Drop-Shoulder Tee',
      shirtPrice: 6800,
      size: 'L',
      color: { name: 'Obsidian Black', hex: '#141414', dark: true },
      view: 'front',
      text: '',
      inkColor: '#FFFFFF',
      artScale: 85,
      artTop: 26,
      textSize: 18,
      offsetX: 0,
      offsetY: 0,
      file: null,
      previewDataUrl: '',
    },
  };

  const CUSTOM_GARMENT_COLORS = [
    { name: 'Obsidian Black', hex: '#141414', dark: true },
    { name: 'Charcoal Slate', hex: '#303030', dark: true },
    { name: 'Ash Grey', hex: '#888888', dark: false },
    { name: 'Light Mist', hex: '#d4d4d4', dark: false },
    { name: 'Optic White', hex: '#f2f2f2', dark: false },
  ];

  const SHIRT_TYPE_PRICES = {
    'Oversized Drop-Shoulder Tee': 6800,
    'Heavyweight Boxy T-Shirt': 6200,
    'Structured Overshirt': 10500,
    '500GSM Pullover Hoodie': 13500,
  };

  // ------------------ UTILITIES ------------------
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(message) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'opacity 0.25s, transform 0.25s';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function buildWhatsAppUrl(messageText) {
    const num = (window.SESH_CONFIG && window.SESH_CONFIG.WHATSAPP_NUMBER) || '94741601003';
    return `https://wa.me/${num}?text=${encodeURIComponent(messageText)}`;
  }

  // ------------------ INTRO ANIMATION & GSAP ------------------
  function initIntroAnimation() {
    const overlay = document.getElementById('intro-overlay');
    const skipBtn = document.getElementById('skip-intro-btn');
    if (!overlay) {
      document.body.classList.remove('intro-locked');
      runHeroEntrance();
      return;
    }

    if (prefersReducedMotion) {
      overlay.classList.add('is-hidden');
      document.body.classList.remove('intro-locked');
      runHeroEntrance();
      return;
    }

    let dismissed = false;
    const dismissIntro = () => {
      if (dismissed) return;
      dismissed = true;
      overlay.classList.add('is-leaving');
      document.body.classList.remove('intro-locked');
      runHeroEntrance();
      setTimeout(() => {
        overlay.classList.add('is-hidden');
      }, 850);
    };

    if (skipBtn) {
      skipBtn.addEventListener('click', dismissIntro);
    }

    setTimeout(dismissIntro, 2450);
  }

  function runHeroEntrance() {
    if (prefersReducedMotion || !window.gsap) return;
    const gsap = window.gsap;
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero-reveal', {
      yPercent: 110,
      opacity: 0,
      duration: 1.05,
      stagger: 0.14,
    }).from(
      '.hero-fade',
      {
        y: 22,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
      },
      '-=0.55'
    );
  }

  function initScrollAnimations() {
    if (prefersReducedMotion || !window.gsap || !window.ScrollTrigger) return;
    const gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    gsap.utils.toArray('.gs-reveal').forEach((el) => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      });
    });

    const heroBg = document.querySelector('.hero-bg-img');
    if (heroBg) {
      gsap.to(heroBg, {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }
  }

  // ------------------ NAVIGATION & MOBILE DRAWER ------------------
  function initNavigation() {
    const navbar = document.getElementById('navbar');
    const mobileMenu = document.getElementById('mobile-menu');
    const openBtn = document.getElementById('mobile-menu-open');
    const closeBtn = document.getElementById('mobile-menu-close');

    if (navbar && !navbar.classList.contains('is-solid')) {
      const updateNav = () => {
        if (window.scrollY > 36) {
          navbar.classList.add('is-scrolled');
        } else {
          navbar.classList.remove('is-scrolled');
        }
      };
      updateNav();
      window.addEventListener('scroll', updateNav, { passive: true });
    }

    const setMenuOpen = (open) => {
      if (!mobileMenu) return;
      mobileMenu.classList.toggle('is-open', open);
      mobileMenu.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('modal-open', open);
    };

    if (openBtn) openBtn.addEventListener('click', () => setMenuOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setMenuOpen(false));
    if (mobileMenu) {
      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMenuOpen(false));
      });
    }

    const exploreBtn = document.getElementById('explore-collection-btn');
    if (exploreBtn) {
      exploreBtn.addEventListener('click', () => {
        state.activeCategory = 'New Arrivals';
        renderCategoryTabs();
        renderProducts();
      });
    }

    document.querySelectorAll('[data-footer-cat]').forEach((link) => {
      link.addEventListener('click', () => {
        state.activeCategory = link.getAttribute('data-footer-cat') || 'All';
        renderCategoryTabs();
        renderProducts();
      });
    });
  }

  // ------------------ ONLINE STORE ------------------
  function renderCategoryTabs() {
    const wrap = document.getElementById('category-tabs');
    if (!wrap) return;
    const cats = window.SeshData.CATEGORIES;
    wrap.innerHTML = cats
      .map(
        (cat) => `
        <button
          type="button"
          class="category-btn ${state.activeCategory === cat ? 'is-active' : ''}"
          data-category="${escapeHtml(cat)}"
          role="tab"
          aria-selected="${state.activeCategory === cat}"
        >
          ${escapeHtml(cat)}
        </button>
      `
      )
      .join('');

    wrap.querySelectorAll('.category-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.getAttribute('data-category');
        renderCategoryTabs();
        renderProducts(true);
      });
    });
  }

  function getFilteredProducts() {
    let list = state.products.slice();
    const cat = state.activeCategory;
    if (cat === 'New Arrivals') {
      list = list.filter((p) => p.isNewArrival);
    } else if (cat === 'Best Sellers') {
      list = list.filter((p) => p.isBestSeller);
    } else if (cat && cat !== 'All') {
      list = list.filter((p) => p.category === cat);
    }

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      const pa = window.SeshData.evaluatePricing(a);
      const pb = window.SeshData.evaluatePricing(b);
      if (state.sortBy === 'price-asc') return pa.finalPrice - pb.finalPrice;
      if (state.sortBy === 'price-desc') return pb.finalPrice - pa.finalPrice;
      if (state.sortBy === 'discount')
        return pb.effectiveDiscountPercent - pa.effectiveDiscountPercent;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return list;
  }

  function getCardSelection(product) {
    if (!state.cardSelections[product.id]) {
      const firstSize = (product.sizes && product.sizes[0]) || 'M';
      const firstColor = (product.colors && product.colors[0] && product.colors[0].name) || 'Obsidian Black';
      state.cardSelections[product.id] = { size: firstSize, colorName: firstColor };
    }
    return state.cardSelections[product.id];
  }

  function renderProducts(animateFilter = false) {
    const grid = document.getElementById('products-grid');
    const countLabel = document.getElementById('product-count');
    if (!grid) return;

    const list = getFilteredProducts();
    if (countLabel) {
      countLabel.textContent = `${list.length} ${list.length === 1 ? 'ITEM' : 'ITEMS'}`;
    }

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <p style="font-family:var(--font-display); font-size:1.3rem; margin-bottom:0.5rem;">NO PIECES FOUND</p>
          <p style="color:var(--ash-light); margin-bottom:1.25rem;">Try clearing your search or selecting another category.</p>
          <button type="button" id="reset-filters-btn" class="btn btn-outline btn-sm">View All Pieces</button>
        </div>
      `;
      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.activeCategory = 'All';
          state.searchQuery = '';
          const searchInput = document.getElementById('store-search');
          if (searchInput) searchInput.value = '';
          renderCategoryTabs();
          renderProducts(true);
        });
      }
      return;
    }

    grid.innerHTML = list
      .map((product) => {
        const pricing = window.SeshData.evaluatePricing(product);
        const sel = getCardSelection(product);
        const sizes = product.sizes && product.sizes.length ? product.sizes : ['M', 'L'];
        const colors =
          product.colors && product.colors.length
            ? product.colors
            : [{ name: 'Obsidian Black', hex: '#0d0d0d' }];

        return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
          <div class="product-media">
            <img
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.name)}"
              class="product-img"
              loading="lazy"
            />
            <div class="product-badges">
              <div class="badge-group">
                ${
                  pricing.hasActiveDiscount
                    ? `<span class="badge badge-discount">-${pricing.effectiveDiscountPercent}% OFF</span>`
                    : ''
                }
                ${product.isNewArrival ? '<span class="badge badge-tag">NEW</span>' : ''}
                ${product.isBestSeller ? '<span class="badge badge-tag">BEST SELLER</span>' : ''}
              </div>
            </div>
            <div class="product-quick-actions">
              <button type="button" class="quick-view-btn" data-quickview="${escapeHtml(product.id)}">
                <i data-lucide="eye" width="14" height="14"></i>
                <span>Quick View</span>
              </button>
            </div>
          </div>

          <div class="product-body">
            <div>
              <span class="product-category-label">${escapeHtml(product.category)}</span>
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
            </div>

            <div class="product-price-row">
              <span class="price-current">${window.SeshData.formatPrice(pricing.finalPrice)}</span>
              ${
                pricing.hasActiveDiscount
                  ? `<span class="price-original">${window.SeshData.formatPrice(pricing.originalPrice)}</span>`
                  : ''
              }
            </div>

            <div class="product-selectors">
              <div class="swatch-row">
                <div class="color-swatches" role="group" aria-label="Colours for ${escapeHtml(product.name)}">
                  ${colors
                    .map(
                      (c) => `
                    <button
                      type="button"
                      class="color-dot ${sel.colorName === c.name ? 'is-selected' : ''}"
                      style="background-color:${escapeHtml(c.hex)};"
                      data-select-color="${escapeHtml(c.name)}"
                      data-pid="${escapeHtml(product.id)}"
                      title="${escapeHtml(c.name)}"
                      aria-label="Colour ${escapeHtml(c.name)}"
                    ></button>
                  `
                    )
                    .join('')}
                </div>
                <span class="selected-color-name">${escapeHtml(sel.colorName)}</span>
              </div>

              <div class="size-pills" role="group" aria-label="Sizes for ${escapeHtml(product.name)}">
                ${sizes
                  .map(
                    (s) => `
                  <button
                    type="button"
                    class="size-pill ${sel.size === s ? 'is-selected' : ''}"
                    data-select-size="${escapeHtml(s)}"
                    data-pid="${escapeHtml(product.id)}"
                  >${escapeHtml(s)}</button>
                `
                  )
                  .join('')}
              </div>

              <div style="display:flex; gap:0.45rem; margin-top:0.25rem;">
                <button
                  type="button"
                  class="card-add-btn"
                  data-add-cart="${escapeHtml(product.id)}"
                  style="margin-top:0;"
                >
                  <i data-lucide="shopping-bag" width="14" height="14"></i>
                  <span>Add to Cart</span>
                </button>
                <button
                  type="button"
                  class="btn btn-dark btn-sm"
                  data-quickview="${escapeHtml(product.id)}"
                  aria-label="Quick view ${escapeHtml(product.name)}"
                  title="Quick View"
                >
                  <i data-lucide="maximize-2" width="14" height="14"></i>
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    bindProductCardEvents();
    refreshIcons();

    if (animateFilter && !prefersReducedMotion && window.gsap) {
      window.gsap.fromTo(
        '#products-grid .product-card',
        { opacity: 0, y: 20, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.05, ease: 'power3.out' }
      );
    }
  }

  function bindProductCardEvents() {
    document.querySelectorAll('[data-select-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pid');
        const colorName = btn.getAttribute('data-select-color');
        const product = state.products.find((p) => p.id === pid);
        if (!product) return;
        const sel = getCardSelection(product);
        sel.colorName = colorName;
        const card = btn.closest('.product-card');
        card.querySelectorAll('.color-dot').forEach((d) =>
          d.classList.toggle('is-selected', d.getAttribute('data-select-color') === colorName)
        );
        const label = card.querySelector('.selected-color-name');
        if (label) label.textContent = colorName;
      });
    });

    document.querySelectorAll('[data-select-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pid');
        const size = btn.getAttribute('data-select-size');
        const product = state.products.find((p) => p.id === pid);
        if (!product) return;
        const sel = getCardSelection(product);
        sel.size = size;
        const card = btn.closest('.product-card');
        card.querySelectorAll('.size-pill').forEach((s) =>
          s.classList.toggle('is-selected', s.getAttribute('data-select-size') === size)
        );
      });
    });

    document.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-add-cart');
        const product = state.products.find((p) => p.id === pid);
        if (!product) return;
        const sel = getCardSelection(product);
        addToCart(product, sel.size, sel.colorName, 1);
      });
    });

    document.querySelectorAll('[data-quickview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-quickview');
        openQuickView(pid);
      });
    });
  }

  // ------------------ QUICK VIEW MODAL ------------------
  function openQuickView(productId) {
    const product = state.products.find((p) => p.id === productId);
    const modal = document.getElementById('quickview-modal');
    const body = document.getElementById('quickview-body');
    if (!product || !modal || !body) return;

    const pricing = window.SeshData.evaluatePricing(product);
    const sel = getCardSelection(product);
    let qvSize = sel.size;
    let qvColor = sel.colorName;
    let qvQty = 1;

    const sizes = product.sizes && product.sizes.length ? product.sizes : ['M', 'L'];
    const colors =
      product.colors && product.colors.length
        ? product.colors
        : [{ name: 'Obsidian Black', hex: '#0d0d0d' }];

    body.innerHTML = `
      <div class="quickview-grid">
        <div>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="quickview-img" />
        </div>
        <div class="quickview-details">
          <div>
            <span class="product-category-label">${escapeHtml(product.category)}</span>
            <h3 style="font-family:var(--font-display); font-size:1.6rem; line-height:1.15; margin-top:0.25rem;">
              ${escapeHtml(product.name)}
            </h3>
          </div>

          <div class="product-price-row">
            <span class="price-current" style="font-size:1.35rem;">${window.SeshData.formatPrice(pricing.finalPrice)}</span>
            ${
              pricing.hasActiveDiscount
                ? `<span class="price-original" style="font-size:1rem;">${window.SeshData.formatPrice(pricing.originalPrice)}</span>
                   <span class="badge badge-discount">-${pricing.effectiveDiscountPercent}% OFF</span>`
                : ''
            }
          </div>

          <p style="color:var(--light-grey); font-size:0.92rem; line-height:1.65;">
            ${escapeHtml(product.description || 'Luxury monochrome heavyweight garment crafted by SESH ONLINE.')}
          </p>

          <div>
            <span class="form-label" style="display:block; margin-bottom:0.45rem;">Colour: <strong id="qv-color-label">${escapeHtml(qvColor)}</strong></span>
            <div class="color-swatches">
              ${colors
                .map(
                  (c) => `
                <button
                  type="button"
                  class="color-dot ${qvColor === c.name ? 'is-selected' : ''}"
                  style="width:24px; height:24px; background-color:${escapeHtml(c.hex)};"
                  data-qv-color="${escapeHtml(c.name)}"
                  title="${escapeHtml(c.name)}"
                ></button>
              `
                )
                .join('')}
            </div>
          </div>

          <div>
            <span class="form-label" style="display:block; margin-bottom:0.45rem;">Size</span>
            <div class="size-pills">
              ${sizes
                .map(
                  (s) => `
                <button
                  type="button"
                  class="size-pill ${qvSize === s ? 'is-selected' : ''}"
                  style="padding:0.45rem 0.8rem; font-size:0.78rem;"
                  data-qv-size="${escapeHtml(s)}"
                >${escapeHtml(s)}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div>
            <span class="form-label" style="display:block; margin-bottom:0.45rem;">Quantity</span>
            <div class="qty-stepper">
              <button type="button" class="qty-btn" id="qv-qty-dec">-</button>
              <span class="qty-value" id="qv-qty-val">1</span>
              <button type="button" class="qty-btn" id="qv-qty-inc">+</button>
            </div>
          </div>

          <button type="button" id="qv-add-btn" class="btn btn-primary btn-block" style="margin-top:auto;">
            <i data-lucide="shopping-bag" width="16" height="16"></i>
            <span>ADD TO CART — ${window.SeshData.formatPrice(pricing.finalPrice)}</span>
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-qv-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qvColor = btn.getAttribute('data-qv-color');
        body.querySelector('#qv-color-label').textContent = qvColor;
        body.querySelectorAll('[data-qv-color]').forEach((b) =>
          b.classList.toggle('is-selected', b.getAttribute('data-qv-color') === qvColor)
        );
      });
    });

    body.querySelectorAll('[data-qv-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qvSize = btn.getAttribute('data-qv-size');
        body.querySelectorAll('[data-qv-size]').forEach((b) =>
          b.classList.toggle('is-selected', b.getAttribute('data-qv-size') === qvSize)
        );
      });
    });

    const qvQtyEl = body.querySelector('#qv-qty-val');
    const qvAddBtn = body.querySelector('#qv-add-btn');
    const updateQvTotal = () => {
      qvQtyEl.textContent = String(qvQty);
      qvAddBtn.querySelector('span').textContent = `ADD TO CART — ${window.SeshData.formatPrice(
        pricing.finalPrice * qvQty
      )}`;
    };

    body.querySelector('#qv-qty-dec').addEventListener('click', () => {
      if (qvQty > 1) {
        qvQty--;
        updateQvTotal();
      }
    });
    body.querySelector('#qv-qty-inc').addEventListener('click', () => {
      qvQty++;
      updateQvTotal();
    });

    qvAddBtn.addEventListener('click', () => {
      addToCart(product, qvSize, qvColor, qvQty);
      closeAllModals();
    });

    openModal('quickview-modal');
    refreshIcons();
  }

  // ------------------ SHOPPING CART & LOCALSTORAGE ------------------
  function loadCart() {
    state.cart = window.SeshAPI.getCart();
    renderCart();
  }

  function addToCart(product, size, colorName, quantity = 1) {
    const key = `${product.id}__${size}__${colorName}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      const pricing = window.SeshData.evaluatePricing(product);
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        size,
        color: colorName,
        quantity,
        unitPrice: pricing.finalPrice,
        originalPrice: pricing.originalPrice,
        image: product.image,
      });
    }
    window.SeshAPI.saveCart(state.cart);
    renderCart(true);
    showToast(`Added ${product.name} (${size}) to bag.`);
  }

  function getResolvedCartTotals() {
    let subtotal = 0;
    let total = 0;

    const resolvedItems = state.cart.map((item) => {
      const liveProduct = state.products.find((p) => p.id === item.productId);
      const pricing = liveProduct
        ? window.SeshData.evaluatePricing(liveProduct)
        : {
            originalPrice: item.originalPrice || item.unitPrice,
            finalPrice: item.unitPrice,
            hasActiveDiscount: (item.originalPrice || item.unitPrice) > item.unitPrice,
          };

      const qty = Math.max(1, Number(item.quantity) || 1);
      const lineOriginal = pricing.originalPrice * qty;
      const lineTotal = pricing.finalPrice * qty;
      subtotal += lineOriginal;
      total += lineTotal;

      return {
        ...item,
        name: liveProduct ? liveProduct.name : item.name,
        image: liveProduct ? liveProduct.image : item.image,
        unitPrice: pricing.finalPrice,
        originalPrice: pricing.originalPrice,
        hasDiscount: pricing.hasActiveDiscount,
        lineTotal,
        quantity: qty,
      };
    });

    const savings = Math.max(0, subtotal - total);
    const totalCount = resolvedItems.reduce((acc, i) => acc + i.quantity, 0);
    return { resolvedItems, subtotal, savings, total, totalCount };
  }

  function renderCart(bumpBadge = false) {
    const { resolvedItems, subtotal, savings, total, totalCount } = getResolvedCartTotals();
    const countEl = document.getElementById('cart-count');
    const drawerCountEl = document.getElementById('drawer-item-count');
    const bodyEl = document.getElementById('cart-items-body');
    const subtotalEl = document.getElementById('cart-subtotal');
    const savingsRow = document.getElementById('cart-savings-row');
    const savingsEl = document.getElementById('cart-savings');
    const totalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('open-checkout-btn');

    if (countEl) {
      countEl.textContent = String(totalCount);
      if (bumpBadge) {
        countEl.classList.add('is-bump');
        setTimeout(() => countEl.classList.remove('is-bump'), 320);
      }
    }
    if (drawerCountEl) drawerCountEl.textContent = String(totalCount);
    if (subtotalEl) subtotalEl.textContent = window.SeshData.formatPrice(subtotal);
    if (totalEl) totalEl.textContent = window.SeshData.formatPrice(total);
    if (savingsRow && savingsEl) {
      savingsRow.style.display = savings > 0 ? 'flex' : 'none';
      savingsEl.textContent = `- ${window.SeshData.formatPrice(savings)}`;
    }
    if (checkoutBtn) checkoutBtn.disabled = resolvedItems.length === 0;

    if (!bodyEl) return;

    if (!resolvedItems.length) {
      bodyEl.innerHTML = `
        <div class="cart-empty">
          <i data-lucide="shopping-bag" width="32" height="32" style="margin:0 auto 0.75rem; opacity:0.6;"></i>
          <p style="font-family:var(--font-display); font-size:1.1rem; color:var(--white); margin-bottom:0.4rem;">YOUR BAG IS EMPTY</p>
          <p style="font-size:0.85rem;">Explore our monochrome streetwear pieces to add items here.</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    bodyEl.innerHTML = resolvedItems
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cart-item-img" />
        <div class="cart-item-info">
          <div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:flex-start;">
            <span class="cart-item-name">${escapeHtml(item.name)}</span>
            <button type="button" class="cart-remove-btn" data-cart-remove="${escapeHtml(item.key)}">Remove</button>
          </div>
          <span class="cart-item-meta">SIZE: ${escapeHtml(item.size)} // COLOUR: ${escapeHtml(item.color)}</span>
          <div class="cart-item-bottom">
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.key)}">-</button>
              <span class="qty-value">${item.quantity}</span>
              <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(item.key)}">+</button>
            </div>
            <div style="text-align:right;">
              <strong style="font-family:var(--font-mono); font-size:0.88rem;">${window.SeshData.formatPrice(item.lineTotal)}</strong>
              ${
                item.hasDiscount
                  ? `<div style="font-family:var(--font-mono); font-size:0.72rem; color:var(--ash); text-decoration:line-through;">${window.SeshData.formatPrice(
                      item.originalPrice * item.quantity
                    )}</div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    `
      )
      .join('');

    bodyEl.querySelectorAll('[data-cart-inc]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.cart.find((c) => c.key === b.getAttribute('data-cart-inc'));
        if (item) {
          item.quantity += 1;
          window.SeshAPI.saveCart(state.cart);
          renderCart();
        }
      });
    });

    bodyEl.querySelectorAll('[data-cart-dec]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.getAttribute('data-cart-dec');
        const item = state.cart.find((c) => c.key === key);
        if (!item) return;
        if (item.quantity > 1) {
          item.quantity -= 1;
        } else {
          state.cart = state.cart.filter((c) => c.key !== key);
        }
        window.SeshAPI.saveCart(state.cart);
        renderCart();
      });
    });

    bodyEl.querySelectorAll('[data-cart-remove]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.getAttribute('data-cart-remove');
        state.cart = state.cart.filter((c) => c.key !== key);
        window.SeshAPI.saveCart(state.cart);
        renderCart();
      });
    });

    refreshIcons();
  }

  function setCartDrawerOpen(open) {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    document.body.classList.toggle('modal-open', open);
  }

  function openModal(modalId) {
    const backdrop = document.getElementById('modal-backdrop');
    const modal = document.getElementById(modalId);
    if (!backdrop || !modal) return;
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('is-open'));
    backdrop.classList.add('is-open');
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeAllModals() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.remove('is-open');
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('is-open'));
    document.body.classList.remove('modal-open');
  }

  function initCartAndCheckout() {
    const openCartBtn = document.getElementById('cart-open-btn');
    const closeCartBtn = document.getElementById('cart-close-btn');
    const drawerBackdrop = document.getElementById('drawer-backdrop');
    const modalBackdrop = document.getElementById('modal-backdrop');
    const openCheckoutBtn = document.getElementById('open-checkout-btn');
    const checkoutForm = document.getElementById('whatsapp-checkout-form');

    if (openCartBtn) openCartBtn.addEventListener('click', () => setCartDrawerOpen(true));
    if (closeCartBtn) closeCartBtn.addEventListener('click', () => setCartDrawerOpen(false));
    if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setCartDrawerOpen(false));
    if (modalBackdrop) modalBackdrop.addEventListener('click', closeAllModals);

    document.querySelectorAll('.modal-close-trigger').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    if (openCheckoutBtn) {
      openCheckoutBtn.addEventListener('click', () => {
        const { resolvedItems, total } = getResolvedCartTotals();
        if (!resolvedItems.length) return;
        setCartDrawerOpen(false);
        const summaryBox = document.getElementById('checkout-summary-box');
        const sentPanel = document.getElementById('checkout-sent-panel');
        if (checkoutForm) checkoutForm.style.display = 'flex';
        if (sentPanel) sentPanel.style.display = 'none';

        if (summaryBox) {
          summaryBox.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:0.78rem;">
              <span>ITEMS IN BAG (${resolvedItems.reduce((s, i) => s + i.quantity, 0)})</span>
              <strong>${window.SeshData.formatPrice(total)}</strong>
            </div>
            <div style="font-size:0.8rem; color:var(--ash-light);">
              ${resolvedItems.map((i) => `${i.quantity}× ${escapeHtml(i.name)} (${escapeHtml(i.size)}, ${escapeHtml(i.color)})`).join(' • ')}
            </div>
          `;
        }
        openModal('checkout-modal');
      });
    }

    if (checkoutForm) {
      checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('co-name').value.trim();
        const phone = document.getElementById('co-phone').value.trim();
        const address = document.getElementById('co-address').value.trim();
        const city = document.getElementById('co-city').value.trim();
        const notes = document.getElementById('co-notes').value.trim();

        if (!name || !phone || !address || !city) {
          showToast('Please fill in Name, Contact Number, Delivery Address, and City.');
          return;
        }

        const { resolvedItems, total } = getResolvedCartTotals();
        if (!resolvedItems.length) {
          showToast('Your shopping bag is empty.');
          return;
        }

        const orderLines = resolvedItems
          .map((item, idx) => {
            const absImage = window.SeshData.resolveAssetUrl(item.image);
            const imgRef = absImage.startsWith('data:')
              ? '[Custom uploaded product image stored in admin]'
              : absImage;
            return [
              `${idx + 1}. Product: ${item.name}`,
              `Size: ${item.size}`,
              `Colour: ${item.color}`,
              `Quantity: ${item.quantity}`,
              `Price: ${window.SeshData.formatPrice(item.lineTotal)}`,
              `Product Image: ${imgRef}`,
            ].join('\n');
          })
          .join('\n\n');

        const message = [
          'NEW ORDER – SESH ONLINE',
          '',
          `Customer Name: ${name}`,
          '',
          `Contact Number: ${phone}`,
          '',
          `Delivery Address: ${address}, ${city}`,
          notes ? `Additional Notes: ${notes}` : null,
          '',
          'ORDER DETAILS:',
          '',
          orderLines,
          '',
          `Total Amount: ${window.SeshData.formatPrice(total)}`,
          '',
          'Please confirm my order.',
        ]
          .filter((line) => line !== null)
          .join('\n');

        // Log order with status: Pending Seller Confirmation
        await window.SeshAPI.createOrder({
          customerName: name,
          contactNumber: phone,
          deliveryAddress: address,
          city,
          notes,
          items: resolvedItems,
          totalAmount: total,
          source: 'WhatsApp Checkout',
        });

        // Optional WhatsApp Business Cloud API Backend Dispatch (if endpoint configured)
        const cloudEndpoint =
          window.SESH_CONFIG && window.SESH_CONFIG.WHATSAPP_CLOUD_API_ENDPOINT;
        if (cloudEndpoint) {
          fetch(cloudEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customerName: name,
              contactNumber: phone,
              deliveryAddress: `${address}, ${city}`,
              notes,
              items: resolvedItems.map((i) => ({
                ...i,
                absoluteImageUrl: window.SeshData.resolveAssetUrl(i.image),
              })),
              totalAmount: total,
            }),
          }).catch(() => {});
        }

        const waUrl = buildWhatsAppUrl(message);
        window.open(waUrl, '_blank', 'noopener,noreferrer');

        // Show non-confirmed summary panel with manual fallback link & copy button
        checkoutForm.style.display = 'none';
        const sentPanel = document.getElementById('checkout-sent-panel');
        const msgPreview = document.getElementById('checkout-message-preview');
        const directLink = document.getElementById('checkout-wa-direct-link');
        const copyBtn = document.getElementById('checkout-copy-btn');

        if (sentPanel) sentPanel.style.display = 'flex';
        if (msgPreview) msgPreview.textContent = message;
        if (directLink) directLink.href = waUrl;
        if (copyBtn) {
          copyBtn.onclick = () => {
            navigator.clipboard.writeText(message).then(() => showToast('Order message copied.'));
          };
        }

        // Clear bag after preparing order
        state.cart = [];
        window.SeshAPI.saveCart([]);
        renderCart();
      });
    }
  }

  // ------------------ CUSTOMIZED SHIRTS ATELIER ------------------
  function buildGarmentSvg(type, hexColor, view) {
    const isHoodie = type.toLowerCase().includes('hoodie');
    const isOvershirt = type.toLowerCase().includes('overshirt');
    const stroke = hexColor === '#f2f2f2' || hexColor === '#d4d4d4' ? '#9e9e9e' : '#3a3a3a';
    const seam = hexColor === '#f2f2f2' || hexColor === '#d4d4d4' ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)';

    if (isHoodie) {
      return `
        <svg class="garment-svg" viewBox="0 0 400 460" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="gShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="rgba(255,255,255,0.08)" />
              <stop offset="100%" stop-color="rgba(0,0,0,0.22)" />
            </linearGradient>
          </defs>
          <!-- Hood -->
          <path d="M148 90 C145 30, 255 30, 252 90 L240 112 L160 112 Z" fill="${hexColor}" stroke="${stroke}" stroke-width="2"/>
          <!-- Body & Long Sleeves -->
          <path d="M148 90 L78 135 L38 295 L72 308 L108 188 L110 418 L290 418 L292 188 L328 308 L362 295 L322 135 L252 90 C230 120, 170 120, 148 90 Z" fill="${hexColor}" stroke="${stroke}" stroke-width="2"/>
          <path d="M148 90 L78 135 L38 295 L72 308 L108 188 L110 418 L290 418 L292 188 L328 308 L362 295 L322 135 L252 90 Z" fill="url(#gShade)"/>
          ${
            view === 'front'
              ? `<path d="M138 302 L262 302 L274 396 L126 396 Z" fill="none" stroke="${seam}" stroke-width="2"/>`
              : ''
          }
          <rect x="110" y="398" width="180" height="20" fill="none" stroke="${seam}" stroke-width="1.5"/>
        </svg>
      `;
    }

    if (isOvershirt) {
      return `
        <svg class="garment-svg" viewBox="0 0 400 460" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="gShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="rgba(255,255,255,0.09)" />
              <stop offset="100%" stop-color="rgba(0,0,0,0.22)" />
            </linearGradient>
          </defs>
          <path d="M150 66 L76 112 L34 290 L72 304 L110 178 L110 415 L290 415 L290 178 L328 304 L366 290 L324 112 L250 66 C230 92, 170 92, 150 66 Z" fill="${hexColor}" stroke="${stroke}" stroke-width="2"/>
          <path d="M150 66 L76 112 L34 290 L72 304 L110 178 L110 415 L290 415 L290 178 L328 304 L366 290 L324 112 L250 66 Z" fill="url(#gShade)"/>
          ${
            view === 'front'
              ? `<path d="M150 66 L178 110 L200 84 L222 110 L250 66" fill="none" stroke="${seam}" stroke-width="2"/>
                 <line x1="200" y1="86" x2="200" y2="415" stroke="${seam}" stroke-width="2"/>`
              : `<line x1="112" y1="145" x2="288" y2="145" stroke="${seam}" stroke-width="1.5"/>`
          }
        </svg>
      `;
    }

    const isOversized = type.toLowerCase().includes('oversized');
    const sleeveX = isOversized ? 26 : 42;
    const sleeveY = isOversized ? 232 : 210;

    return `
      <svg class="garment-svg" viewBox="0 0 400 460" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="rgba(255,255,255,0.08)" />
            <stop offset="100%" stop-color="rgba(0,0,0,0.22)" />
          </linearGradient>
        </defs>
        <path d="M148 72 L78 108 L${sleeveX} ${sleeveY} L86 248 L112 186 L112 414 L288 414 L288 186 L314 248 L${400 - sleeveX} ${sleeveY} L322 108 L252 72 C228 104, 172 104, 148 72 Z" fill="${hexColor}" stroke="${stroke}" stroke-width="2"/>
        <path d="M148 72 L78 108 L${sleeveX} ${sleeveY} L86 248 L112 186 L112 414 L288 414 L288 186 L314 248 L${400 - sleeveX} ${sleeveY} L322 108 L252 72 C228 104, 172 104, 148 72 Z" fill="url(#gShade)"/>
        ${
          view === 'front'
            ? `<path d="M148 72 C172 114, 228 114, 252 72" fill="none" stroke="${seam}" stroke-width="4"/>`
            : `<path d="M150 72 C176 86, 224 86, 250 72" fill="none" stroke="${seam}" stroke-width="3"/>`
        }
        <line x1="112" y1="398" x2="288" y2="398" stroke="${seam}" stroke-width="1.5"/>
      </svg>
    `;
  }

  function updateCustomMockup() {
    const svgWrap = document.getElementById('garment-svg-wrapper');
    const printZone = document.getElementById('print-zone');
    const artLayer = document.getElementById('print-artwork-layer');
    const artImg = document.getElementById('custom-artwork-img');
    const textRender = document.getElementById('custom-text-render');
    const placeholderHint = document.getElementById('print-placeholder-hint');
    const garmentLabel = document.getElementById('mockup-garment-label');

    if (!svgWrap) return;

    svgWrap.innerHTML = buildGarmentSvg(
      state.custom.shirtType,
      state.custom.color.hex,
      state.custom.view
    );

    if (garmentLabel) {
      garmentLabel.textContent = `${state.custom.shirtType} — ${state.custom.color.name} (${state.custom.size}) [${state.custom.view.toUpperCase()}]`;
    }

    if (printZone) {
      printZone.classList.toggle('has-dark-garment', state.custom.color.dark);
      printZone.classList.toggle('has-light-garment', !state.custom.color.dark);
      printZone.style.top = `${state.custom.artTop}%`;
    }

    if (artLayer) {
      const scale = state.custom.artScale / 100;
      artLayer.style.transform = `translate(${state.custom.offsetX}px, ${state.custom.offsetY}px) scale(${scale})`;
    }

    const hasArtwork = Boolean(state.custom.previewDataUrl);
    const hasText = Boolean(state.custom.text.trim());

    if (artImg) {
      artImg.style.display = hasArtwork ? 'block' : 'none';
      if (hasArtwork) artImg.src = state.custom.previewDataUrl;
    }

    if (textRender) {
      textRender.style.display = hasText ? 'block' : 'none';
      textRender.textContent = state.custom.text;
      textRender.style.color = state.custom.inkColor;
      textRender.style.fontSize = `${state.custom.textSize}px`;
    }

    if (placeholderHint) {
      placeholderHint.style.display = hasArtwork || hasText ? 'none' : 'block';
      placeholderHint.style.color = state.custom.color.dark ? '#d4d4d4' : '#262626';
    }
  }

  function initCustomizer() {
    const colorChipsWrap = document.getElementById('custom-color-chips');
    const shirtTypeSel = document.getElementById('custom-shirt-type');
    const shirtSizeSel = document.getElementById('custom-shirt-size');
    const textInput = document.getElementById('custom-text-input');
    const inkSel = document.getElementById('custom-ink-select');
    const scaleSlider = document.getElementById('art-scale-slider');
    const ySlider = document.getElementById('art-y-slider');
    const textSlider = document.getElementById('text-size-slider');
    const viewFrontBtn = document.getElementById('view-front-btn');
    const viewBackBtn = document.getElementById('view-back-btn');
    const fileInput = document.getElementById('custom-file-input');
    const clearFileBtn = document.getElementById('clear-custom-file-btn');
    const fileStatus = document.getElementById('custom-file-status');
    const storageNotice = document.getElementById('custom-storage-notice');
    const previewBtn = document.getElementById('custom-preview-btn');
    const customForm = document.getElementById('custom-order-form');
    const printZone = document.getElementById('print-zone');

    if (!colorChipsWrap) return;

    if (storageNotice) {
      storageNotice.innerHTML = window.SeshAPI.isSupabaseConfigured()
        ? '<strong>Cloud Storage Connected:</strong> Your uploaded design will be uploaded securely to SESH Cloud Storage and included as a direct public URL in your WhatsApp order.'
        : '<strong>Demo Mode Active (Local Browser):</strong> Live garment preview runs locally. Because cloud storage is not configured in Demo Mode, a public artwork link is not generated—please attach your design image directly inside the WhatsApp chat after clicking Send.';
    }

    const renderColorChips = () => {
      colorChipsWrap.innerHTML = CUSTOM_GARMENT_COLORS.map(
        (c) => `
        <button
          type="button"
          class="custom-color-chip ${state.custom.color.name === c.name ? 'is-selected' : ''}"
          data-custom-color="${escapeHtml(c.name)}"
        >
          <span class="custom-color-dot" style="background:${escapeHtml(c.hex)};"></span>
          <span>${escapeHtml(c.name)}</span>
        </button>
      `
      ).join('');

      colorChipsWrap.querySelectorAll('[data-custom-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = btn.getAttribute('data-custom-color');
          const found = CUSTOM_GARMENT_COLORS.find((c) => c.name === name);
          if (found) {
            state.custom.color = found;
            // Auto-switch ink for readability unless user picks manually
            if (inkSel) {
              state.custom.inkColor = found.dark ? '#FFFFFF' : '#111111';
              inkSel.value = state.custom.inkColor;
            }
            renderColorChips();
            updateCustomMockup();
          }
        });
      });
    };

    renderColorChips();
    updateCustomMockup();

    if (shirtTypeSel) {
      shirtTypeSel.addEventListener('change', () => {
        state.custom.shirtType = shirtTypeSel.value;
        state.custom.shirtPrice = SHIRT_TYPE_PRICES[shirtTypeSel.value] || 6500;
        updateCustomMockup();
      });
    }

    if (shirtSizeSel) {
      shirtSizeSel.addEventListener('change', () => {
        state.custom.size = shirtSizeSel.value;
        updateCustomMockup();
      });
    }

    if (textInput) {
      textInput.addEventListener('input', () => {
        state.custom.text = textInput.value;
        updateCustomMockup();
      });
    }

    if (inkSel) {
      inkSel.addEventListener('change', () => {
        state.custom.inkColor = inkSel.value;
        updateCustomMockup();
      });
    }

    if (scaleSlider) {
      scaleSlider.addEventListener('input', () => {
        state.custom.artScale = Number(scaleSlider.value);
        document.getElementById('art-scale-val').textContent = `${scaleSlider.value}%`;
        updateCustomMockup();
      });
    }

    if (ySlider) {
      ySlider.addEventListener('input', () => {
        state.custom.artTop = Number(ySlider.value);
        document.getElementById('art-y-val').textContent = `${ySlider.value}%`;
        updateCustomMockup();
      });
    }

    if (textSlider) {
      textSlider.addEventListener('input', () => {
        state.custom.textSize = Number(textSlider.value);
        document.getElementById('text-size-val').textContent = `${textSlider.value}px`;
        updateCustomMockup();
      });
    }

    if (viewFrontBtn && viewBackBtn) {
      viewFrontBtn.addEventListener('click', () => {
        state.custom.view = 'front';
        viewFrontBtn.classList.add('is-active');
        viewBackBtn.classList.remove('is-active');
        updateCustomMockup();
      });
      viewBackBtn.addEventListener('click', () => {
        state.custom.view = 'back';
        viewBackBtn.classList.add('is-active');
        viewFrontBtn.classList.remove('is-active');
        updateCustomMockup();
      });
    }

    // Pointer drag inside print zone
    if (printZone) {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let baseX = 0;
      let baseY = 0;
      printZone.addEventListener('pointerdown', (e) => {
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        baseX = state.custom.offsetX;
        baseY = state.custom.offsetY;
        printZone.setPointerCapture(e.pointerId);
      });
      printZone.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        state.custom.offsetX = Math.max(-40, Math.min(40, baseX + (e.clientX - startX)));
        state.custom.offsetY = Math.max(-50, Math.min(50, baseY + (e.clientY - startY)));
        updateCustomMockup();
      });
      const stopDrag = () => {
        dragging = false;
      };
      printZone.addEventListener('pointerup', stopDrag);
      printZone.addEventListener('pointercancel', stopDrag);
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        state.custom.file = file;
        const reader = new FileReader();
        reader.onload = () => {
          state.custom.previewDataUrl = String(reader.result || '');
          if (fileStatus) fileStatus.textContent = `Uploaded: ${file.name} (${Math.round(file.size / 1024)} KB)`;
          if (clearFileBtn) clearFileBtn.style.display = 'inline-flex';
          updateCustomMockup();
          showToast('Artwork loaded onto shirt preview.');
        };
        reader.readAsDataURL(file);
      });
    }

    if (clearFileBtn) {
      clearFileBtn.addEventListener('click', () => {
        state.custom.file = null;
        state.custom.previewDataUrl = '';
        state.custom.offsetX = 0;
        state.custom.offsetY = 0;
        if (fileInput) fileInput.value = '';
        if (fileStatus) fileStatus.textContent = 'PNG, JPG, SVG or WEBP (Transparent PNG recommended)';
        clearFileBtn.style.display = 'none';
        updateCustomMockup();
      });
    }

    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        const stageClone = document.getElementById('mockup-stage').cloneNode(true);
        stageClone.removeAttribute('id');
        const mount = document.getElementById('custom-preview-mount');
        const specs = document.getElementById('custom-preview-specs');
        if (mount) {
          mount.innerHTML = '';
          mount.appendChild(stageClone);
        }
        if (specs) {
          specs.textContent = `${state.custom.shirtType} • Size ${state.custom.size} • ${state.custom.color.name} • Side: ${state.custom.view.toUpperCase()}${
            state.custom.text ? ` • Custom Text: "${state.custom.text}"` : ''
          }`;
        }
        openModal('custom-preview-modal');
      });
    }

    if (customForm) {
      customForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const customerName = document.getElementById('custom-customer-name').value.trim();
        const customerPhone = document.getElementById('custom-customer-phone').value.trim();
        const customerAddress = document.getElementById('custom-customer-address').value.trim();
        const instructions = document.getElementById('custom-instructions').value.trim();
        const submitBtn = document.getElementById('custom-submit-btn');

        if (!customerName || !customerPhone) {
          showToast('Please enter Customer Name and WhatsApp Number.');
          return;
        }

        if (!state.custom.file && !state.custom.text.trim()) {
          showToast('Please upload artwork or enter custom text before sending.');
          return;
        }

        const originalLabel = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>PREPARING CUSTOM ORDER...</span>';

        let publicArtworkUrl = '';
        let artworkDeliveryNote = 'No graphic file uploaded (text-only design).';

        try {
          if (state.custom.file) {
            if (window.SeshAPI.isSupabaseConfigured()) {
              const uploaded = await window.SeshAPI.uploadImage(state.custom.file, 'CUSTOM_ARTWORK');
              if (uploaded.isPublicUrl) {
                publicArtworkUrl = uploaded.url;
                artworkDeliveryNote = publicArtworkUrl;
              }
            } else {
              artworkDeliveryNote = `[File "${state.custom.file.name}" previewed locally in Demo Mode — please attach this file directly in WhatsApp chat]`;
            }
          }

          const customPrice = SHIRT_TYPE_PRICES[state.custom.shirtType] || 6500;

          await window.SeshAPI.createOrder({
            customerName,
            contactNumber: customerPhone,
            deliveryAddress: customerAddress || 'Provided in WhatsApp',
            city: '',
            notes: `Custom ${state.custom.view.toUpperCase()} Print | Text: "${
              state.custom.text || 'None'
            }" | ${instructions}`,
            items: [
              {
                productId: 'custom-atelier',
                name: `CUSTOM: ${state.custom.shirtType}`,
                size: state.custom.size,
                color: state.custom.color.name,
                quantity: 1,
                unitPrice: customPrice,
                image: 'images/product-custom-atelier.jpg',
              },
            ],
            totalAmount: customPrice,
            source: 'Customized Shirt Studio',
            customArtworkUrl: publicArtworkUrl,
          });

          const message = [
            'NEW CUSTOM SHIRT ORDER – SESH ONLINE',
            '',
            `Customer Name: ${customerName}`,
            `Contact Number: ${customerPhone}`,
            customerAddress ? `Delivery Address: ${customerAddress}` : null,
            '',
            'CUSTOMIZATION DETAILS:',
            `Garment Type: ${state.custom.shirtType}`,
            `Shirt Colour: ${state.custom.color.name}`,
            `Shirt Size: ${state.custom.size}`,
            `Print Side: ${state.custom.view.toUpperCase()}`,
            `Custom Name / Text: ${state.custom.text.trim() || 'None'}`,
            `Print Ink Tone: ${state.custom.inkColor}`,
            `Artwork Scale / Position: ${state.custom.artScale}% / ${state.custom.artTop}% from top`,
            `Artwork / Design File: ${artworkDeliveryNote}`,
            `Special Instructions: ${instructions || 'None'}`,
            '',
            `Estimated Base Price: ${window.SeshData.formatPrice(customPrice)}`,
            '',
            'Please review my custom design and confirm my order.',
          ]
            .filter((x) => x !== null)
            .join('\n');

          const waUrl = buildWhatsAppUrl(message);
          window.open(waUrl, '_blank', 'noopener,noreferrer');

          showToast(
            publicArtworkUrl
              ? 'Artwork uploaded & WhatsApp order opened!'
              : 'WhatsApp custom order opened! Remember to attach your artwork file in chat if in Demo Mode.'
          );
        } catch (err) {
          showToast(err.message || 'Unable to process custom order.');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalLabel;
          refreshIcons();
        }
      });
    }
  }

  // ------------------ CUSTOMER REVIEWS SLIDER ------------------
  function getReviewsPerView() {
    if (window.innerWidth <= 720) return 1;
    if (window.innerWidth <= 1180) return 2;
    return 3;
  }

  function renderReviews() {
    const track = document.getElementById('reviews-track');
    const dotsWrap = document.getElementById('reviews-dots');
    const demoPill = document.getElementById('reviews-demo-pill');
    if (!track) return;

    const list = state.reviews;
    const hasDemo = list.some((r) => r.isDemo);
    if (demoPill) demoPill.style.display = hasDemo ? 'inline-flex' : 'none';

    if (!list.length) {
      track.innerHTML = `<div class="review-card"><p class="review-quote">No customer reviews yet.</p></div>`;
      if (dotsWrap) dotsWrap.innerHTML = '';
      return;
    }

    track.innerHTML = list
      .map((rev) => {
        const initials = (rev.customerName || 'S')
          .split(/\s+/)
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();
        const stars = Array.from({ length: Math.max(1, Math.min(5, rev.rating || 5)) })
          .map(() => '<i data-lucide="star" width="14" height="14" fill="currentColor"></i>')
          .join('');

        return `
        <article class="review-card">
          <div>
            <div class="review-top" style="margin-bottom:1rem;">
              <div class="review-stars" aria-label="${rev.rating} out of 5 stars">${stars}</div>
              <span class="review-badge">${rev.isDemo ? 'DEMO SAMPLE' : 'VERIFIED CLIENT'}</span>
            </div>
            <p class="review-quote">“${escapeHtml(rev.comment)}”</p>
          </div>

          <div class="review-author">
            ${
              rev.avatar
                ? `<img src="${escapeHtml(rev.avatar)}" alt="${escapeHtml(rev.customerName)}" class="review-avatar" />`
                : `<div class="review-avatar" aria-hidden="true">${escapeHtml(initials)}</div>`
            }
            <div>
              <div class="review-name">${escapeHtml(rev.customerName)}</div>
              <div class="review-meta">
                ${escapeHtml(rev.location || 'Sri Lanka')}${rev.productPurchased ? ` • ${escapeHtml(rev.productPurchased)}` : ''}
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    updateReviewSliderPosition();
    refreshIcons();
  }

  function updateReviewSliderPosition() {
    const track = document.getElementById('reviews-track');
    const dotsWrap = document.getElementById('reviews-dots');
    if (!track || !state.reviews.length) return;

    const perView = getReviewsPerView();
    const maxSlide = Math.max(0, state.reviews.length - perView);
    if (state.reviewSlide > maxSlide) state.reviewSlide = maxSlide;
    if (state.reviewSlide < 0) state.reviewSlide = 0;

    const firstCard = track.querySelector('.review-card');
    if (firstCard) {
      const gap = 20;
      const offset = state.reviewSlide * (firstCard.getBoundingClientRect().width + gap);
      track.style.transform = `translateX(-${offset}px)`;
    }

    if (dotsWrap) {
      dotsWrap.innerHTML = Array.from({ length: maxSlide + 1 })
        .map(
          (_, i) => `
          <button
            type="button"
            class="slider-dot ${i === state.reviewSlide ? 'is-active' : ''}"
            data-slide-idx="${i}"
            aria-label="Go to review slide ${i + 1}"
          ></button>
        `
        )
        .join('');
      dotsWrap.querySelectorAll('.slider-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          state.reviewSlide = Number(dot.getAttribute('data-slide-idx'));
          updateReviewSliderPosition();
        });
      });
    }
  }

  function initReviewsControls() {
    const prevBtn = document.getElementById('reviews-prev');
    const nextBtn = document.getElementById('reviews-next');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const maxSlide = Math.max(0, state.reviews.length - getReviewsPerView());
        state.reviewSlide = state.reviewSlide <= 0 ? maxSlide : state.reviewSlide - 1;
        updateReviewSliderPosition();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const maxSlide = Math.max(0, state.reviews.length - getReviewsPerView());
        state.reviewSlide = state.reviewSlide >= maxSlide ? 0 : state.reviewSlide + 1;
        updateReviewSliderPosition();
      });
    }
    window.addEventListener('resize', updateReviewSliderPosition);
  }

  // ------------------ CONTACT FORM (contact.html) ------------------
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ct-name').value.trim();
      const phone = document.getElementById('ct-phone').value.trim();
      const subject = document.getElementById('ct-subject').value;
      const msg = document.getElementById('ct-message').value.trim();

      if (!name || !phone || !msg) {
        showToast('Please fill in your name, contact number, and message.');
        return;
      }

      const fullMsg = [
        'CONTACT INQUIRY – SESH ONLINE',
        '',
        `Name: ${name}`,
        `Contact: ${phone}`,
        `Topic: ${subject}`,
        '',
        'Message:',
        msg,
      ].join('\n');

      const waUrl = buildWhatsAppUrl(fullMsg);
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      const box = document.getElementById('contact-confirm-box');
      const fallback = document.getElementById('contact-wa-fallback');
      if (box) box.style.display = 'block';
      if (fallback) fallback.href = waUrl;
      showToast('Inquiry formatted for WhatsApp.');
    });
  }

  // ------------------ BOOTSTRAP ------------------
  async function loadDynamicStoreData() {
    const modeLabel = document.getElementById('store-mode-label');
    if (modeLabel) {
      modeLabel.textContent = window.SeshAPI.getModeLabel();
    }

    const [products, reviews] = await Promise.all([
      window.SeshAPI.fetchProducts({ includeInactive: false }),
      window.SeshAPI.fetchReviews(),
    ]);

    state.products = products;
    state.reviews = reviews;

    renderCategoryTabs();
    renderProducts(false);
    renderReviews();
    renderCart();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    refreshIcons();
    initNavigation();
    initIntroAnimation();
    initCartAndCheckout();
    initCustomizer();
    initReviewsControls();
    initContactForm();
    loadCart();

    const searchInput = document.getElementById('store-search');
    const sortSelect = document.getElementById('store-sort');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.searchQuery = searchInput.value;
        renderProducts(false);
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sortBy = sortSelect.value;
        renderProducts(true);
      });
    }

    await loadDynamicStoreData();
    initScrollAnimations();

    // Sync live updates when Admin adds/edits products or reviews in another tab
    window.SeshAPI.subscribeSync(() => {
      loadDynamicStoreData();
    });
  });
})();
