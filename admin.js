/**
 * SESH ONLINE — Admin Dashboard Controller
 *
 * Security:
 * - Zero hardcoded passwords or credential checks exist in client code.
 * - Uses Supabase Authentication + RLS when configured in assets/config.js.
 * - Falls back to clearly-labelled localStorage Demo Mode when unconfigured.
 */
(function () {
  'use strict';

  const adminState = {
    products: [],
    orders: [],
    reviews: [],
    activeTab: 'overview',
  };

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

  function toast(msg) {
    const stack = document.getElementById('admin-toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // ------------------ AUTHENTICATION ------------------
  async function initAuthGate() {
    const loginView = document.getElementById('login-view');
    const dashView = document.getElementById('dashboard-view');
    const modeNotice = document.getElementById('login-mode-notice');
    const demoBtn = document.getElementById('enter-demo-btn');
    const loginForm = document.getElementById('admin-login-form');
    const errorBox = document.getElementById('login-error');

    const isCloud = window.SeshAPI.isSupabaseConfigured();

    if (isCloud) {
      modeNotice.innerHTML =
        '<strong>Supabase Auth Connected:</strong> Sign in with your configured admin account (e.g. username <code>Sesh2026</code> mapped via <code>ADMIN_AUTH_DOMAIN</code> or full Supabase admin email).';
      demoBtn.style.display = 'none';
    } else {
      modeNotice.innerHTML =
        '<strong>Demo Mode (LocalStorage Only):</strong> Supabase is not configured in <code>assets/config.js</code>. To avoid insecure client-side passwords on public hosting, configure Supabase Auth for live login—or open the local Demo Workspace below.';
      demoBtn.style.display = 'inline-flex';
    }

    const session = await window.SeshAPI.getAdminSession();
    if (session) {
      showDashboard();
      return;
    }

    loginView.style.display = 'flex';
    dashView.style.display = 'none';

    demoBtn.addEventListener('click', () => {
      window.SeshAPI.enterDemoAdmin();
      showDashboard();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.style.display = 'none';

      if (!isCloud) {
        errorBox.textContent =
          'Supabase Auth is not configured yet. Follow README.md to configure Supabase credentials in assets/config.js, or click "Enter Local Demo Admin Workspace".';
        errorBox.style.display = 'block';
        return;
      }

      const username = document.getElementById('admin-username').value.trim();
      const password = document.getElementById('admin-password').value;
      const loginBtn = document.getElementById('admin-login-btn');

      if (!username || !password) {
        errorBox.textContent = 'Please enter both Username and Password.';
        errorBox.style.display = 'block';
        return;
      }

      loginBtn.disabled = true;
      try {
        await window.SeshAPI.signInAdmin(username, password);
        showDashboard();
      } catch (err) {
        errorBox.textContent = err.message || 'Authentication failed.';
        errorBox.style.display = 'block';
      } finally {
        loginBtn.disabled = false;
      }
    });
  }

  async function showDashboard() {
    document.getElementById('login-view').style.display = 'none';
    document.getElementById('dashboard-view').style.display = 'grid';

    const isCloud = window.SeshAPI.isSupabaseConfigured();
    document.getElementById('admin-mode-badge').textContent = window.SeshAPI.getModeLabel();
    document.getElementById('admin-demo-banner').style.display = isCloud ? 'none' : 'block';
    document.getElementById('reset-demo-btn').style.display = isCloud ? 'none' : 'inline-flex';

    await refreshAllData();
    refreshIcons();
  }

  // ------------------ DATA LOADING & RENDERING ------------------
  async function refreshAllData() {
    const [products, orders, reviews] = await Promise.all([
      window.SeshAPI.fetchProducts({ includeInactive: true }),
      window.SeshAPI.fetchOrders(),
      window.SeshAPI.fetchReviews(),
    ]);

    adminState.products = products;
    adminState.orders = orders;
    adminState.reviews = reviews;

    renderOverview();
    renderProductsTable();
    renderDiscountsTable();
    renderOrdersTable();
    renderReviewsTable();
    refreshIcons();
  }

  function renderOverview() {
    const totalProducts = adminState.products.length;
    const activeProducts = adminState.products.filter((p) => p.active).length;
    const discountedProducts = adminState.products.filter(
      (p) => window.SeshData.evaluatePricing(p).hasActiveDiscount
    ).length;
    const totalOrders = adminState.orders.length;

    document.getElementById('stat-total-products').textContent = String(totalProducts);
    document.getElementById('stat-active-products').textContent = String(activeProducts);
    document.getElementById('stat-discounted-products').textContent = String(discountedProducts);
    document.getElementById('stat-total-orders').textContent = String(totalOrders);

    const recentBody = document.getElementById('overview-recent-orders');
    const recent = adminState.orders.slice(0, 5);
    if (!recent.length) {
      recentBody.innerHTML = '<tr><td colspan="6" style="color:var(--ash-light);">No orders recorded yet.</td></tr>';
      return;
    }

    recentBody.innerHTML = recent
      .map(
        (o) => `
      <tr>
        <td style="font-family:var(--font-mono); font-size:0.78rem;">${escapeHtml(o.id)}</td>
        <td>
          <strong>${escapeHtml(o.customerName)}</strong><br/>
          <span style="font-size:0.75rem; color:var(--ash-light);">${escapeHtml(o.contactNumber)}</span>
        </td>
        <td>${(o.items || []).map((i) => `${i.quantity}× ${escapeHtml(i.name)}`).join('<br/>')}</td>
        <td style="font-family:var(--font-mono);">${window.SeshData.formatPrice(o.totalAmount)}</td>
        <td style="font-size:0.78rem; color:var(--ash-light);">${new Date(o.createdAt).toLocaleDateString()}</td>
        <td><span class="pill ${o.status === 'Confirmed' || o.status === 'Completed' ? 'pill-active' : 'pill-muted'}">${escapeHtml(o.status)}</span></td>
      </tr>
    `
      )
      .join('');
  }

  function renderProductsTable() {
    const tbody = document.getElementById('products-table-body');
    if (!adminState.products.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--ash-light);">No products added yet. Click "Add Product" above.</td></tr>';
      return;
    }

    tbody.innerHTML = adminState.products
      .map((p) => {
        const pricing = window.SeshData.evaluatePricing(p);
        return `
        <tr>
          <td><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="table-thumb" /></td>
          <td>
            <strong>${escapeHtml(p.name)}</strong><br/>
            <span style="font-size:0.75rem; color:var(--ash-light);">
              ${p.isNewArrival ? 'New Arrival ' : ''}${p.isBestSeller ? '• Best Seller' : ''}
            </span>
          </td>
          <td>${escapeHtml(p.category)}</td>
          <td style="font-family:var(--font-mono);">
            <div>${window.SeshData.formatPrice(pricing.finalPrice)}</div>
            ${
              pricing.hasActiveDiscount
                ? `<small style="color:var(--ash-light); text-decoration:line-through;">${window.SeshData.formatPrice(pricing.originalPrice)}</small>
                   <small>(-${pricing.effectiveDiscountPercent}%)</small>`
                : ''
            }
          </td>
          <td style="font-size:0.76rem; color:var(--light-grey);">
            Sizes: ${(p.sizes || []).join(', ')}<br/>
            Colours: ${(p.colors || []).map((c) => escapeHtml(c.name)).join(', ')}
          </td>
          <td>
            <button type="button" class="pill ${p.active ? 'pill-active' : 'pill-muted'}" data-toggle-active="${escapeHtml(p.id)}">
              ${p.active ? 'Active' : 'Inactive'}
            </button>
          </td>
          <td>
            <div class="action-row">
              <button type="button" class="btn btn-outline btn-sm" data-edit-product="${escapeHtml(p.id)}">Edit</button>
              <button type="button" class="btn btn-dark btn-sm" data-delete-product="${escapeHtml(p.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('[data-toggle-active]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-toggle-active');
        const product = adminState.products.find((x) => x.id === id);
        if (!product) return;
        await window.SeshAPI.saveProduct({ ...product, active: !product.active });
        toast(`Product ${!product.active ? 'activated' : 'deactivated'}.`);
        await refreshAllData();
      });
    });

    tbody.querySelectorAll('[data-edit-product]').forEach((btn) => {
      btn.addEventListener('click', () => openProductModal(btn.getAttribute('data-edit-product')));
    });

    tbody.querySelectorAll('[data-delete-product]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-product');
        if (!window.confirm('Delete this product permanently?')) return;
        await window.SeshAPI.deleteProduct(id);
        toast('Product deleted.');
        await refreshAllData();
      });
    });
  }

  function renderDiscountsTable() {
    const tbody = document.getElementById('discounts-table-body');
    tbody.innerHTML = adminState.products
      .map((p) => {
        const pricing = window.SeshData.evaluatePricing(p);
        const scheduleLabel =
          p.discountStart || p.discountEnd
            ? `${p.discountStart || 'Any'} → ${p.discountEnd || 'Ongoing'}`
            : 'Always On';
        return `
        <tr>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td style="font-family:var(--font-mono);">${window.SeshData.formatPrice(pricing.originalPrice)}</td>
          <td style="font-family:var(--font-mono);">${pricing.computedDiscountPct}%</td>
          <td style="font-family:var(--font-mono);">${window.SeshData.formatPrice(pricing.computedSalePrice)}</td>
          <td style="font-size:0.78rem; color:var(--ash-light);">${escapeHtml(scheduleLabel)}</td>
          <td>
            <span class="pill ${pricing.hasActiveDiscount ? 'pill-active' : 'pill-muted'}">
              ${escapeHtml(pricing.discountStatus)}
            </span>
          </td>
          <td>
            <div class="action-row">
              <button type="button" class="btn btn-outline btn-sm" data-edit-discount="${escapeHtml(p.id)}">Set / Edit</button>
              ${
                pricing.hasDiscountConfigured
                  ? `<button type="button" class="btn btn-dark btn-sm" data-clear-discount="${escapeHtml(p.id)}">Remove</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('[data-edit-discount]').forEach((btn) => {
      btn.addEventListener('click', () => openDiscountModal(btn.getAttribute('data-edit-discount')));
    });

    tbody.querySelectorAll('[data-clear-discount]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const p = adminState.products.find((x) => x.id === btn.getAttribute('data-clear-discount'));
        if (!p) return;
        await window.SeshAPI.saveProduct({
          ...p,
          discountPercent: 0,
          salePrice: null,
          discountStart: '',
          discountEnd: '',
        });
        toast('Discount removed.');
        await refreshAllData();
      });
    });
  }

  function renderOrdersTable() {
    const tbody = document.getElementById('orders-table-body');
    if (!adminState.orders.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="color:var(--ash-light);">No orders yet.</td></tr>';
      return;
    }

    const STATUS_OPTIONS = [
      'Pending Seller Confirmation',
      'Confirmed',
      'In Production',
      'Dispatched',
      'Completed',
      'Cancelled',
    ];

    tbody.innerHTML = adminState.orders
      .map((o) => {
        const itemLines = (o.items || [])
          .map(
            (i) =>
              `<div>${i.quantity}× <strong>${escapeHtml(i.name)}</strong> (${escapeHtml(i.size)}, ${escapeHtml(i.color)})</div>`
          )
          .join('');
        return `
        <tr>
          <td style="font-family:var(--font-mono); font-size:0.78rem;">
            ${escapeHtml(o.id)}<br/>
            <span class="eyebrow" style="font-size:0.6rem;">${escapeHtml(o.source || 'WhatsApp')}</span>
            ${o.isDemo ? '<div class="pill pill-muted" style="margin-top:0.25rem;">DEMO</div>' : ''}
          </td>
          <td>
            <strong>${escapeHtml(o.customerName)}</strong><br/>
            <span style="font-size:0.76rem; color:var(--ash-light);">${escapeHtml(o.contactNumber)}</span><br/>
            <span style="font-size:0.74rem; color:var(--ash);">${escapeHtml(o.deliveryAddress)} ${escapeHtml(o.city)}</span>
          </td>
          <td>
            ${itemLines}
            ${
              o.notes
                ? `<div style="font-size:0.74rem; color:var(--ash-light); margin-top:0.25rem;">Note: ${escapeHtml(o.notes)}</div>`
                : ''
            }
            ${
              o.customArtworkUrl
                ? `<a href="${escapeHtml(o.customArtworkUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin-top:0.3rem; font-size:0.74rem; text-decoration:underline;">View Custom Artwork &rarr;</a>`
                : ''
            }
          </td>
          <td style="font-family:var(--font-mono); font-weight:700;">${window.SeshData.formatPrice(o.totalAmount)}</td>
          <td style="font-size:0.78rem; color:var(--ash-light);">${new Date(o.createdAt).toLocaleString()}</td>
          <td>
            <select class="select" style="min-width:190px; padding:0.45rem 0.6rem; font-size:0.76rem;" data-order-status="${escapeHtml(o.id)}">
              ${STATUS_OPTIONS.map(
                (st) => `<option value="${escapeHtml(st)}" ${o.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`
              ).join('')}
            </select>
          </td>
        </tr>
      `;
      })
      .join('');

    tbody.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await window.SeshAPI.updateOrderStatus(sel.getAttribute('data-order-status'), sel.value);
        toast('Order status updated.');
        await refreshAllData();
      });
    });
  }

  function renderReviewsTable() {
    const tbody = document.getElementById('reviews-table-body');
    if (!adminState.reviews.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="color:var(--ash-light);">No reviews yet.</td></tr>';
      return;
    }

    tbody.innerHTML = adminState.reviews
      .map(
        (r) => `
      <tr>
        <td>
          <strong>${escapeHtml(r.customerName)}</strong><br/>
          <span style="font-size:0.75rem; color:var(--ash-light);">${escapeHtml(r.location || '')}</span>
        </td>
        <td style="font-family:var(--font-mono);">${'★'.repeat(r.rating || 5)}</td>
        <td style="max-width:340px; font-size:0.82rem; color:var(--light-grey);">“${escapeHtml(r.comment)}”</td>
        <td style="font-size:0.78rem;">${escapeHtml(r.productPurchased || '—')}</td>
        <td><span class="pill ${r.isDemo ? 'pill-muted' : 'pill-active'}">${r.isDemo ? 'DEMO' : 'LIVE'}</span></td>
        <td>
          <div class="action-row">
            <button type="button" class="btn btn-outline btn-sm" data-edit-review="${escapeHtml(r.id)}">Edit</button>
            <button type="button" class="btn btn-dark btn-sm" data-delete-review="${escapeHtml(r.id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');

    tbody.querySelectorAll('[data-edit-review]').forEach((btn) => {
      btn.addEventListener('click', () => openReviewModal(btn.getAttribute('data-edit-review')));
    });

    tbody.querySelectorAll('[data-delete-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this customer review?')) return;
        await window.SeshAPI.deleteReview(btn.getAttribute('data-delete-review'));
        toast('Review deleted.');
        await refreshAllData();
      });
    });
  }

  // ------------------ MODALS ------------------
  function openAdminModal(id) {
    document.getElementById('admin-modal-backdrop').classList.add('is-open');
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('is-open'));
    document.getElementById(id).classList.add('is-open');
  }

  function closeAdminModals() {
    document.getElementById('admin-modal-backdrop').classList.remove('is-open');
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('is-open'));
  }

  function parseColorsInput(str) {
    return str
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, hex] = part.split(':').map((s) => s.trim());
        return { name: name || 'Obsidian Black', hex: hex || '#0d0d0d' };
      });
  }

  function openProductModal(productId = null) {
    const p = productId ? adminState.products.find((x) => x.id === productId) : null;
    document.getElementById('product-modal-title').textContent = p ? 'EDIT PRODUCT' : 'ADD NEW PRODUCT';
    document.getElementById('pf-id').value = p ? p.id : '';
    document.getElementById('pf-name').value = p ? p.name : '';
    document.getElementById('pf-category').value = p ? p.category : 'T-Shirts';
    document.getElementById('pf-description').value = p ? p.description || '' : '';
    document.getElementById('pf-original-price').value = p ? p.originalPrice : '';
    document.getElementById('pf-discount-pct').value = p ? p.discountPercent || 0 : 0;
    document.getElementById('pf-sale-price').value = p && p.salePrice ? p.salePrice : '';
    document.getElementById('pf-discount-start').value = p ? p.discountStart || '' : '';
    document.getElementById('pf-discount-end').value = p ? p.discountEnd || '' : '';
    document.getElementById('pf-image-url').value = p ? p.image : 'images/product-tee-obsidian.jpg';
    document.getElementById('pf-image-file').value = '';
    document.getElementById('pf-new-arrival').checked = p ? Boolean(p.isNewArrival) : true;
    document.getElementById('pf-best-seller').checked = p ? Boolean(p.isBestSeller) : false;
    document.getElementById('pf-active').checked = p ? Boolean(p.active) : true;

    const sizes = p && p.sizes ? p.sizes : ['S', 'M', 'L', 'XL'];
    document.querySelectorAll('#pf-sizes-group input[type="checkbox"]').forEach((cb) => {
      cb.checked = sizes.includes(cb.value);
    });

    const colorsStr =
      p && p.colors
        ? p.colors.map((c) => `${c.name}:${c.hex}`).join(', ')
        : 'Obsidian Black:#0d0d0d, Ash Grey:#8a8a8a, Optic White:#f2f2f2';
    document.getElementById('pf-colors-input').value = colorsStr;

    openAdminModal('product-modal');
  }

  function openDiscountModal(productId) {
    const p = adminState.products.find((x) => x.id === productId);
    if (!p) return;
    const pricing = window.SeshData.evaluatePricing(p);
    document.getElementById('df-id').value = p.id;
    document.getElementById('df-product-name').textContent = p.name;
    document.getElementById('df-original-label').textContent = `Original Price: ${window.SeshData.formatPrice(p.originalPrice)}`;
    document.getElementById('df-pct').value = pricing.computedDiscountPct;
    document.getElementById('df-sale-price').value = pricing.computedSalePrice;
    document.getElementById('df-start').value = p.discountStart || '';
    document.getElementById('df-end').value = p.discountEnd || '';
    openAdminModal('discount-modal');
  }

  function openReviewModal(reviewId = null) {
    const r = reviewId ? adminState.reviews.find((x) => x.id === reviewId) : null;
    document.getElementById('review-modal-title').textContent = r ? 'EDIT REVIEW' : 'ADD CUSTOMER REVIEW';
    document.getElementById('rf-id').value = r ? r.id : '';
    document.getElementById('rf-name').value = r ? r.customerName : '';
    document.getElementById('rf-location').value = r ? r.location || '' : '';
    document.getElementById('rf-rating').value = r ? String(r.rating || 5) : '5';
    document.getElementById('rf-product').value = r ? r.productPurchased || '' : '';
    document.getElementById('rf-comment').value = r ? r.comment : '';
    document.getElementById('rf-avatar-url').value = r ? r.avatar || '' : '';
    document.getElementById('rf-avatar-file').value = '';
    document.getElementById('rf-is-demo').checked = r ? Boolean(r.isDemo) : false;
    openAdminModal('review-modal');
  }

  function bindEvents() {
    const sidebar = document.getElementById('admin-sidebar');
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => sidebar.classList.toggle('is-open'));
    }

    const switchTab = (tab) => {
      adminState.activeTab = tab;
      document.querySelectorAll('.sidebar-btn').forEach((b) =>
        b.classList.toggle('is-active', b.getAttribute('data-tab') === tab)
      );
      document.querySelectorAll('.tab-panel').forEach((p) =>
        p.classList.toggle('is-active', p.id === `tab-${tab}`)
      );
      const titles = {
        overview: 'DASHBOARD OVERVIEW',
        products: 'PRODUCT MANAGEMENT',
        discounts: 'DISCOUNT MANAGEMENT',
        orders: 'ORDER MANAGEMENT',
        reviews: 'CUSTOMER REVIEWS',
      };
      document.getElementById('topbar-title').textContent = titles[tab] || 'DASHBOARD';
      sidebar.classList.remove('is-open');
    };

    document.querySelectorAll('.sidebar-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-jump-tab')));
    });

    document.getElementById('admin-logout-btn').addEventListener('click', async () => {
      await window.SeshAPI.signOutAdmin();
      window.location.reload();
    });

    document.getElementById('reset-demo-btn').addEventListener('click', async () => {
      if (!window.confirm('Reset local demo products, reviews, and orders back to defaults?')) return;
      window.SeshAPI.resetDemoData();
      toast('Demo data reset.');
      await refreshAllData();
    });

    document.getElementById('open-add-product-btn').addEventListener('click', () => openProductModal(null));
    document.getElementById('open-add-review-btn').addEventListener('click', () => openReviewModal(null));
    document.getElementById('clear-demo-reviews-btn').addEventListener('click', async () => {
      const demos = adminState.reviews.filter((r) => r.isDemo);
      if (!demos.length) {
        toast('No demo reviews present.');
        return;
      }
      if (!window.confirm(`Remove ${demos.length} demo sample reviews?`)) return;
      for (const r of demos) {
        await window.SeshAPI.deleteReview(r.id);
      }
      toast('Demo reviews removed.');
      await refreshAllData();
    });

    document.getElementById('admin-modal-backdrop').addEventListener('click', closeAdminModals);
    document.querySelectorAll('.admin-modal-close').forEach((b) => b.addEventListener('click', closeAdminModals));

    // Live auto-calculation in Product Form
    const pfOrig = document.getElementById('pf-original-price');
    const pfPct = document.getElementById('pf-discount-pct');
    const pfSale = document.getElementById('pf-sale-price');

    const syncProductPriceFromPct = () => {
      const orig = Number(pfOrig.value) || 0;
      const pct = Math.max(0, Math.min(95, Number(pfPct.value) || 0));
      pfSale.value = pct > 0 && orig > 0 ? String(Math.round(orig * (1 - pct / 100))) : '';
    };
    pfOrig.addEventListener('input', syncProductPriceFromPct);
    pfPct.addEventListener('input', syncProductPriceFromPct);
    pfSale.addEventListener('input', () => {
      const orig = Number(pfOrig.value) || 0;
      const sale = Number(pfSale.value) || 0;
      if (orig > 0 && sale > 0 && sale < orig) {
        pfPct.value = String(Math.round(((orig - sale) / orig) * 100));
      }
    });

    // Save Product Form
    document.getElementById('product-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('pf-name').value.trim();
      const originalPrice = Number(document.getElementById('pf-original-price').value);
      if (!name || !originalPrice) {
        toast('Product name and original price are required.');
        return;
      }

      const submitBtn = document.getElementById('pf-submit-btn');
      submitBtn.disabled = true;

      try {
        let imageUrl = document.getElementById('pf-image-url').value.trim() || 'images/product-tee-obsidian.jpg';
        const fileInput = document.getElementById('pf-image-file');
        if (fileInput.files && fileInput.files[0]) {
          const uploaded = await window.SeshAPI.uploadImage(fileInput.files[0], 'PRODUCTS');
          imageUrl = uploaded.url;
        }

        const sizes = Array.from(
          document.querySelectorAll('#pf-sizes-group input[type="checkbox"]:checked')
        ).map((cb) => cb.value);

        const colors = parseColorsInput(document.getElementById('pf-colors-input').value);
        const pct = Number(pfPct.value) || 0;
        const saleVal = pfSale.value ? Number(pfSale.value) : null;

        await window.SeshAPI.saveProduct({
          id: document.getElementById('pf-id').value || undefined,
          name,
          category: document.getElementById('pf-category').value,
          description: document.getElementById('pf-description').value.trim(),
          originalPrice,
          discountPercent: pct,
          salePrice: pct > 0 ? saleVal : null,
          discountStart: document.getElementById('pf-discount-start').value,
          discountEnd: document.getElementById('pf-discount-end').value,
          sizes: sizes.length ? sizes : ['M', 'L'],
          colors: colors.length ? colors : [{ name: 'Obsidian Black', hex: '#0d0d0d' }],
          image: imageUrl,
          isNewArrival: document.getElementById('pf-new-arrival').checked,
          isBestSeller: document.getElementById('pf-best-seller').checked,
          active: document.getElementById('pf-active').checked,
        });

        toast('Product saved & synced to storefront.');
        closeAdminModals();
        await refreshAllData();
      } catch (err) {
        toast(err.message || 'Error saving product.');
      } finally {
        submitBtn.disabled = false;
      }
    });

    // Live Discount Modal Sync
    const dfPct = document.getElementById('df-pct');
    const dfSale = document.getElementById('df-sale-price');
    dfPct.addEventListener('input', () => {
      const p = adminState.products.find((x) => x.id === document.getElementById('df-id').value);
      if (!p) return;
      const pct = Math.max(0, Math.min(95, Number(dfPct.value) || 0));
      dfSale.value = String(Math.round(p.originalPrice * (1 - pct / 100)));
    });
    dfSale.addEventListener('input', () => {
      const p = adminState.products.find((x) => x.id === document.getElementById('df-id').value);
      if (!p || !p.originalPrice) return;
      const sale = Number(dfSale.value) || 0;
      if (sale > 0 && sale <= p.originalPrice) {
        dfPct.value = String(Math.round(((p.originalPrice - sale) / p.originalPrice) * 100));
      }
    });

    document.getElementById('df-remove-btn').addEventListener('click', async () => {
      const p = adminState.products.find((x) => x.id === document.getElementById('df-id').value);
      if (!p) return;
      await window.SeshAPI.saveProduct({
        ...p,
        discountPercent: 0,
        salePrice: null,
        discountStart: '',
        discountEnd: '',
      });
      toast('Discount removed.');
      closeAdminModals();
      await refreshAllData();
    });

    document.getElementById('discount-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p = adminState.products.find((x) => x.id === document.getElementById('df-id').value);
      if (!p) return;
      const pct = Math.max(0, Math.min(95, Number(dfPct.value) || 0));
      const salePrice = pct > 0 ? Number(dfSale.value) || Math.round(p.originalPrice * (1 - pct / 100)) : null;

      await window.SeshAPI.saveProduct({
        ...p,
        discountPercent: pct,
        salePrice,
        discountStart: document.getElementById('df-start').value,
        discountEnd: document.getElementById('df-end').value,
      });

      toast('Discount updated.');
      closeAdminModals();
      await refreshAllData();
    });

    // Save Review Form
    document.getElementById('review-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const customerName = document.getElementById('rf-name').value.trim();
      const comment = document.getElementById('rf-comment').value.trim();
      if (!customerName || !comment) {
        toast('Customer name and feedback are required.');
        return;
      }

      let avatarUrl = document.getElementById('rf-avatar-url').value.trim();
      const avatarFile = document.getElementById('rf-avatar-file');
      if (avatarFile.files && avatarFile.files[0]) {
        const uploaded = await window.SeshAPI.uploadImage(avatarFile.files[0], 'REVIEWS');
        avatarUrl = uploaded.url;
      }

      await window.SeshAPI.saveReview({
        id: document.getElementById('rf-id').value || undefined,
        customerName,
        location: document.getElementById('rf-location').value.trim(),
        rating: Number(document.getElementById('rf-rating').value) || 5,
        productPurchased: document.getElementById('rf-product').value.trim(),
        comment,
        avatar: avatarUrl,
        isDemo: document.getElementById('rf-is-demo').checked,
      });

      toast('Customer review saved.');
      closeAdminModals();
      await refreshAllData();
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    refreshIcons();
    bindEvents();
    await initAuthGate();
  });
})();
