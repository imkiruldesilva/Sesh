/**
 * SESH ONLINE - Unified Backend & Local Demo Store Adapter
 *
 * Uses Supabase (Auth, Postgres, Storage) when SUPABASE_URL and SUPABASE_ANON_KEY
 * are set in assets/config.js. Otherwise runs in clearly-labelled Demo Mode using
 * browser localStorage + BroadcastChannel cross-tab synchronization.
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    PRODUCTS: 'sesh_products_v1',
    REVIEWS: 'sesh_reviews_v1',
    ORDERS: 'sesh_orders_v1',
    CART: 'sesh_cart_v1',
    DEMO_ADMIN: 'sesh_demo_admin_session',
  };

  let supabaseClient = null;
  let syncChannel = null;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      syncChannel = new BroadcastChannel('sesh_store_sync');
    }
  } catch (err) {
    syncChannel = null;
  }

  function getConfig() {
    return global.SESH_CONFIG || {};
  }

  function isSupabaseConfigured() {
    const cfg = getConfig();
    return Boolean(
      cfg.SUPABASE_URL &&
        cfg.SUPABASE_ANON_KEY &&
        !cfg.SUPABASE_URL.includes('YOUR-PROJECT') &&
        !cfg.SUPABASE_ANON_KEY.includes('YOUR-PUBLIC')
    );
  }

  function getSupabaseClient() {
    if (!isSupabaseConfigured()) return null;
    if (supabaseClient) return supabaseClient;
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      const cfg = getConfig();
      supabaseClient = global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      return supabaseClient;
    }
    return null;
  }

  function readLocal(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return JSON.parse(JSON.stringify(fallback));
      const parsed = JSON.parse(raw);
      return parsed;
    } catch (e) {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function writeLocal(key, data) {
    global.localStorage.setItem(key, JSON.stringify(data));
    broadcastSync(key);
  }

  function broadcastSync(topic) {
    if (syncChannel) {
      try {
        syncChannel.postMessage({ topic, timestamp: Date.now() });
      } catch (e) {
        // Ignore broadcast errors
      }
    }
  }

  function subscribeSync(callback) {
    const onStorage = (ev) => {
      if (Object.values(STORAGE_KEYS).includes(ev.key)) {
        callback(ev.key);
      }
    };
    global.addEventListener('storage', onStorage);
    let onBroadcast = null;
    if (syncChannel) {
      onBroadcast = (ev) => callback(ev.data && ev.data.topic);
      syncChannel.addEventListener('message', onBroadcast);
    }
    return () => {
      global.removeEventListener('storage', onStorage);
      if (syncChannel && onBroadcast) {
        syncChannel.removeEventListener('message', onBroadcast);
      }
    };
  }

  function ensureLocalSeed() {
    if (!global.localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
      writeLocal(STORAGE_KEYS.PRODUCTS, global.SeshData.DEFAULT_PRODUCTS);
    }
    if (!global.localStorage.getItem(STORAGE_KEYS.REVIEWS)) {
      writeLocal(STORAGE_KEYS.REVIEWS, global.SeshData.DEFAULT_REVIEWS);
    }
    if (!global.localStorage.getItem(STORAGE_KEYS.ORDERS)) {
      writeLocal(STORAGE_KEYS.ORDERS, global.SeshData.DEFAULT_ORDERS);
    }
  }

  /**
   * Maps DB snake_case row to frontend camelCase product object
   */
  function normalizeProductRow(row) {
    return {
      id: row.id,
      name: row.name,
      category: row.category,
      isNewArrival: Boolean(row.is_new_arrival ?? row.isNewArrival),
      isBestSeller: Boolean(row.is_best_seller ?? row.isBestSeller),
      description: row.description || '',
      originalPrice: Number(row.original_price ?? row.originalPrice ?? 0),
      discountPercent: Number(row.discount_percent ?? row.discountPercent ?? 0),
      salePrice:
        row.sale_price !== undefined
          ? row.sale_price !== null
            ? Number(row.sale_price)
            : null
          : row.salePrice !== undefined && row.salePrice !== null
          ? Number(row.salePrice)
          : null,
      discountStart: row.discount_start ?? row.discountStart ?? '',
      discountEnd: row.discount_end ?? row.discountEnd ?? '',
      sizes: Array.isArray(row.sizes) ? row.sizes : ['S', 'M', 'L', 'XL'],
      colors: Array.isArray(row.colors)
        ? row.colors
        : [{ name: 'Obsidian Black', hex: '#0d0d0d' }],
      image: row.image_url ?? row.image ?? 'images/product-tee-obsidian.png',
      active: row.active !== undefined ? Boolean(row.active) : true,
      createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    };
  }

  function toProductDbPayload(p) {
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      is_new_arrival: Boolean(p.isNewArrival),
      is_best_seller: Boolean(p.isBestSeller),
      description: p.description || '',
      original_price: Number(p.originalPrice) || 0,
      discount_percent: Number(p.discountPercent) || 0,
      sale_price: p.salePrice !== null && p.salePrice !== '' ? Number(p.salePrice) : null,
      discount_start: p.discountStart || null,
      discount_end: p.discountEnd || null,
      sizes: p.sizes || ['S', 'M', 'L', 'XL'],
      colors: p.colors || [{ name: 'Obsidian Black', hex: '#0d0d0d' }],
      image_url: p.image,
      active: p.active !== undefined ? Boolean(p.active) : true,
    };
  }

  function normalizeReviewRow(row) {
    return {
      id: row.id,
      customerName: row.customer_name ?? row.customerName,
      location: row.location || '',
      rating: Number(row.rating || 5),
      comment: row.comment || '',
      productPurchased: row.product_purchased ?? row.productPurchased ?? '',
      avatar: row.avatar_url ?? row.avatar ?? '',
      isDemo: Boolean(row.is_demo ?? row.isDemo ?? false),
      createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    };
  }

  function normalizeOrderRow(row) {
    return {
      id: row.id,
      customerName: row.customer_name ?? row.customerName,
      contactNumber: row.contact_number ?? row.contactNumber,
      deliveryAddress: row.delivery_address ?? row.deliveryAddress ?? '',
      city: row.city || '',
      notes: row.notes || '',
      items: Array.isArray(row.items) ? row.items : [],
      totalAmount: Number(row.total_amount ?? row.totalAmount ?? 0),
      status: row.status || 'Pending Seller Confirmation',
      source: row.source || 'WhatsApp Checkout',
      customArtworkUrl: row.custom_artwork_url ?? row.customArtworkUrl ?? '',
      isDemo: Boolean(row.is_demo ?? row.isDemo ?? false),
      createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
    };
  }

  /**
   * Compress an uploaded image into a compact DataURL for Demo Mode storage
   */
  function compressImageToDataUrl(file, maxWidth = 850, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => {
          const ratio = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/webp', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const SeshAPI = {
    STORAGE_KEYS,
    isSupabaseConfigured,
    subscribeSync,

    getModeLabel() {
      return isSupabaseConfigured()
        ? 'Live Cloud Mode (Supabase)'
        : 'Demo Mode (Browser LocalStorage Only)';
    },

    // ------------------ AUTHENTICATION ------------------
    resolveAdminEmail(usernameOrEmail) {
      const clean = String(usernameOrEmail || '').trim();
      if (!clean) return '';
      if (clean.includes('@')) return clean;
      const domain = getConfig().ADMIN_AUTH_DOMAIN || 'admin.seshonline.local';
      return `${clean.toLowerCase()}@${domain}`;
    },

    async signInAdmin(usernameOrEmail, password) {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error(
          'Supabase is not configured. Use Demo Mode or configure assets/config.js with Supabase credentials.'
        );
      }
      const email = this.resolveAdminEmail(usernameOrEmail);
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Verify user has admin privileges via admin_users table
      const { data: adminRow, error: adminErr } = await client
        .from('admin_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (adminErr || !adminRow) {
        await client.auth.signOut();
        throw new Error(
          'Account authenticated, but this user is not authorized in the admin_users table.'
        );
      }
      return data.user;
    },

    async signOutAdmin() {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
      global.sessionStorage.removeItem(STORAGE_KEYS.DEMO_ADMIN);
    },

    async getAdminSession() {
      const client = getSupabaseClient();
      if (!client) {
        const isDemo = global.sessionStorage.getItem(STORAGE_KEYS.DEMO_ADMIN) === 'active';
        return isDemo ? { mode: 'demo', user: { username: 'Demo Workspace' } } : null;
      }
      const { data } = await client.auth.getSession();
      if (!data || !data.session) return null;
      return { mode: 'supabase', user: data.session.user };
    },

    enterDemoAdmin() {
      global.sessionStorage.setItem(STORAGE_KEYS.DEMO_ADMIN, 'active');
    },

    // ------------------ STORAGE UPLOAD ------------------
    async uploadImage(file, bucketKey = 'PRODUCTS') {
      if (!file) throw new Error('No file selected.');
      const client = getSupabaseClient();
      const cfg = getConfig();
      const bucket = (cfg.STORAGE_BUCKETS && cfg.STORAGE_BUCKETS[bucketKey]) || 'product-images';

      if (client) {
        const ext = (file.name.split('.').pop() || 'png').replace(/[^a-z0-9]/gi, '');
        const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const filePath = `uploads/${safeName}`;
        const { error: uploadError } = await client.storage
          .from(bucket)
          .upload(filePath, file, { cacheControl: '3600', upsert: false });
        if (uploadError) throw uploadError;

        const { data } = client.storage.from(bucket).getPublicUrl(filePath);
        return { url: data.publicUrl, isPublicUrl: true };
      }

      // Demo Mode fallback (data URL for admin product/review persistence; NOT a public internet URL)
      const dataUrl = await compressImageToDataUrl(file);
      return { url: dataUrl, isPublicUrl: false };
    },

    // ------------------ PRODUCTS ------------------
    async fetchProducts({ includeInactive = false } = {}) {
      const client = getSupabaseClient();
      if (client) {
        let query = client
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });
        if (!includeInactive) {
          query = query.eq('active', true);
        }
        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
          return data.map(normalizeProductRow);
        }
      }

      ensureLocalSeed();
      const list = readLocal(STORAGE_KEYS.PRODUCTS, global.SeshData.DEFAULT_PRODUCTS).map(
        normalizeProductRow
      );
      return includeInactive ? list : list.filter((p) => p.active);
    },

    async saveProduct(product) {
      const normalized = normalizeProductRow({
        ...product,
        id: product.id || `sesh-${Date.now()}`,
        createdAt: product.createdAt || new Date().toISOString(),
      });

      const client = getSupabaseClient();
      if (client) {
        const payload = toProductDbPayload(normalized);
        const { data, error } = await client
          .from('products')
          .upsert(payload, { onConflict: 'id' })
          .select()
          .single();
        if (error) throw error;
        return normalizeProductRow(data);
      }

      ensureLocalSeed();
      const products = readLocal(STORAGE_KEYS.PRODUCTS, global.SeshData.DEFAULT_PRODUCTS);
      const idx = products.findIndex((p) => p.id === normalized.id);
      if (idx >= 0) {
        products[idx] = normalized;
      } else {
        products.unshift(normalized);
      }
      writeLocal(STORAGE_KEYS.PRODUCTS, products);
      return normalized;
    },

    async deleteProduct(productId) {
      const client = getSupabaseClient();
      if (client) {
        const { error } = await client.from('products').delete().eq('id', productId);
        if (error) throw error;
        return true;
      }

      ensureLocalSeed();
      const products = readLocal(STORAGE_KEYS.PRODUCTS, global.SeshData.DEFAULT_PRODUCTS).filter(
        (p) => p.id !== productId
      );
      writeLocal(STORAGE_KEYS.PRODUCTS, products);
      return true;
    },

    // ------------------ REVIEWS ------------------
    async fetchReviews() {
      const client = getSupabaseClient();
      if (client) {
        const { data, error } = await client
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data)) {
          return data.map(normalizeReviewRow);
        }
      }

      ensureLocalSeed();
      return readLocal(STORAGE_KEYS.REVIEWS, global.SeshData.DEFAULT_REVIEWS).map(
        normalizeReviewRow
      );
    },

    async saveReview(review) {
      const normalized = normalizeReviewRow({
        ...review,
        id: review.id || `rev-${Date.now()}`,
        isDemo: review.isDemo !== undefined ? review.isDemo : false,
        createdAt: review.createdAt || new Date().toISOString(),
      });

      const client = getSupabaseClient();
      if (client) {
        const payload = {
          id: normalized.id,
          customer_name: normalized.customerName,
          location: normalized.location,
          rating: normalized.rating,
          comment: normalized.comment,
          product_purchased: normalized.productPurchased,
          avatar_url: normalized.avatar,
          is_demo: normalized.isDemo,
        };
        const { data, error } = await client
          .from('reviews')
          .upsert(payload, { onConflict: 'id' })
          .select()
          .single();
        if (error) throw error;
        return normalizeReviewRow(data);
      }

      ensureLocalSeed();
      const reviews = readLocal(STORAGE_KEYS.REVIEWS, global.SeshData.DEFAULT_REVIEWS);
      const idx = reviews.findIndex((r) => r.id === normalized.id);
      if (idx >= 0) {
        reviews[idx] = normalized;
      } else {
        reviews.unshift(normalized);
      }
      writeLocal(STORAGE_KEYS.REVIEWS, reviews);
      return normalized;
    },

    async deleteReview(reviewId) {
      const client = getSupabaseClient();
      if (client) {
        const { error } = await client.from('reviews').delete().eq('id', reviewId);
        if (error) throw error;
        return true;
      }

      ensureLocalSeed();
      const reviews = readLocal(STORAGE_KEYS.REVIEWS, global.SeshData.DEFAULT_REVIEWS).filter(
        (r) => r.id !== reviewId
      );
      writeLocal(STORAGE_KEYS.REVIEWS, reviews);
      return true;
    },

    // ------------------ ORDERS ------------------
    async fetchOrders() {
      const client = getSupabaseClient();
      if (client) {
        const { data, error } = await client
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data)) {
          return data.map(normalizeOrderRow);
        }
      }

      ensureLocalSeed();
      return readLocal(STORAGE_KEYS.ORDERS, global.SeshData.DEFAULT_ORDERS).map(normalizeOrderRow);
    },

    async createOrder(order) {
      const normalized = normalizeOrderRow({
        ...order,
        id: order.id || `ORD-SESH-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'Pending Seller Confirmation',
        isDemo: !isSupabaseConfigured(),
        createdAt: new Date().toISOString(),
      });

      const client = getSupabaseClient();
      if (client) {
        const payload = {
          id: normalized.id,
          customer_name: normalized.customerName,
          contact_number: normalized.contactNumber,
          delivery_address: normalized.deliveryAddress,
          city: normalized.city,
          notes: normalized.notes,
          items: normalized.items,
          total_amount: normalized.totalAmount,
          status: normalized.status,
          source: normalized.source,
          custom_artwork_url: normalized.customArtworkUrl || null,
          is_demo: false,
        };
        const { error } = await client.from('orders').insert(payload);
        if (error) {
          console.warn('Order logging to Supabase failed:', error.message);
        }
        return normalized;
      }

      ensureLocalSeed();
      const orders = readLocal(STORAGE_KEYS.ORDERS, global.SeshData.DEFAULT_ORDERS);
      orders.unshift(normalized);
      writeLocal(STORAGE_KEYS.ORDERS, orders);
      return normalized;
    },

    async updateOrderStatus(orderId, status) {
      const client = getSupabaseClient();
      if (client) {
        const { error } = await client.from('orders').update({ status }).eq('id', orderId);
        if (error) throw error;
        return true;
      }

      ensureLocalSeed();
      const orders = readLocal(STORAGE_KEYS.ORDERS, global.SeshData.DEFAULT_ORDERS);
      const target = orders.find((o) => o.id === orderId);
      if (target) {
        target.status = status;
        writeLocal(STORAGE_KEYS.ORDERS, orders);
      }
      return true;
    },

    // ------------------ CART (LOCALSTORAGE) ------------------
    getCart() {
      return readLocal(STORAGE_KEYS.CART, []);
    },

    saveCart(cartItems) {
      writeLocal(STORAGE_KEYS.CART, cartItems);
    },

    // ------------------ DEMO RESET ------------------
    resetDemoData() {
      writeLocal(STORAGE_KEYS.PRODUCTS, global.SeshData.DEFAULT_PRODUCTS);
      writeLocal(STORAGE_KEYS.REVIEWS, global.SeshData.DEFAULT_REVIEWS);
      writeLocal(STORAGE_KEYS.ORDERS, global.SeshData.DEFAULT_ORDERS);
    },
  };

  global.SeshAPI = SeshAPI;
})(window);
