/**
 * SESH ONLINE - Default Store Catalog, Pricing Calculator, and Demo Data
 *
 * All demo reviews and demo orders are explicitly flagged `isDemo: true`
 * so visitors and admins can distinguish placeholder content from live records.
 */
(function (global) {
  'use strict';

  const CATEGORIES = [
    'All',
    'New Arrivals',
    'Best Sellers',
    'T-Shirts',
    'Oversized T-Shirts',
    'Shirts',
    'Hoodies',
    'Customized Shirts',
  ];

  const PRODUCT_BASE_CATEGORIES = [
    'T-Shirts',
    'Oversized T-Shirts',
    'Shirts',
    'Hoodies',
    'Customized Shirts',
  ];

  const DEFAULT_PRODUCTS = [
    {
      id: 'sesh-tee-01',
      name: 'OBSIDIAN 280GSM BOXY TEE',
      category: 'T-Shirts',
      isNewArrival: true,
      isBestSeller: true,
      description:
        'Precision-cut boxy silhouette crafted from 280gsm combed heavyweight jersey. Finished with a thick double-ribbed collar and subtle tonal chain-stitch hem.',
      originalPrice: 5000,
      discountPercent: 20,
      salePrice: 4000,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Obsidian Black', hex: '#0d0d0d' },
        { name: 'Ash Grey', hex: '#8b8b8b' },
        { name: 'Optic White', hex: '#f2f2f2' },
      ],
      image: 'images/product-tee-obsidian.jpg',
      active: true,
      createdAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 'sesh-oversized-01',
      name: 'ASH WASH DROP-SHOULDER TEE',
      category: 'Oversized T-Shirts',
      isNewArrival: true,
      isBestSeller: true,
      description:
        'Architectural drop-shoulder oversized fit in enzyme-washed ash jersey. Engineered for structured drape and effortless monochrome layering.',
      originalPrice: 5800,
      discountPercent: 15,
      salePrice: 4930,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Washed Ash', hex: '#7a7a7a' },
        { name: 'Charcoal', hex: '#262626' },
        { name: 'Void Black', hex: '#090909' },
      ],
      image: 'images/product-oversized-ash.jpg',
      active: true,
      createdAt: '2026-12-03T10:00:00Z',
    },
    {
      id: 'sesh-oversized-02',
      name: 'ALABASTER HEAVY OVERSIZED TEE',
      category: 'Oversized T-Shirts',
      isNewArrival: true,
      isBestSeller: false,
      description:
        'Crisp optic-white 300gsm organic cotton oversized tee featuring dropped seams, high mock-rib collar, and clean minimalist drape.',
      originalPrice: 5500,
      discountPercent: 0,
      salePrice: null,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Optic White', hex: '#f5f5f5' },
        { name: 'Light Ash', hex: '#cfcfcf' },
        { name: 'Jet Black', hex: '#0d0d0d' },
      ],
      image: 'images/product-oversized-ivory.jpg',
      active: true,
      createdAt: '2026-12-06T12:00:00Z',
    },
    {
      id: 'sesh-shirt-01',
      name: 'NOIR STRUCTURED TWILL OVERSHIRT',
      category: 'Shirts',
      isNewArrival: true,
      isBestSeller: true,
      description:
        'Tailored streetwear overshirt cut from matte Japanese-weight cotton twill. Concealed button placket, structured collar, and crisp cuff tailoring.',
      originalPrice: 9500,
      discountPercent: 20,
      salePrice: 7600,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Charcoal Noir', hex: '#181818' },
        { name: 'Slate Grey', hex: '#525252' },
      ],
      image: 'images/product-shirt-noir.jpg',
      active: true,
      createdAt: '2026-12-08T09:00:00Z',
    },
    {
      id: 'sesh-shirt-02',
      name: 'ALABASTER POPLIN OVERSHIRT',
      category: 'Shirts',
      isNewArrival: false,
      isBestSeller: false,
      description:
        'Minimalist structured shirt in crisp cool alabaster-ash twill cotton. Concealed placket with tonal buttons and architectural boxy drape.',
      originalPrice: 7200,
      discountPercent: 0,
      salePrice: null,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Concrete Ash', hex: '#a6a6a6' },
        { name: 'Obsidian', hex: '#111111' },
        { name: 'Chalk White', hex: '#ededed' },
      ],
      image: 'images/product-shirt-slate.jpg',
      active: true,
      createdAt: '2026-12-10T11:30:00Z',
    },
    {
      id: 'sesh-hoodie-01',
      name: 'VOID 500GSM DOUBLE-HOOD PULLOVER',
      category: 'Hoodies',
      isNewArrival: true,
      isBestSeller: true,
      description:
        'Signature heavyweight 500gsm brushed fleece pullover featuring a sculptural cord-free double-lined hood, boxy drop shoulders, and deep kangaroo pocket.',
      originalPrice: 12500,
      discountPercent: 20,
      salePrice: 10000,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Void Black', hex: '#080808' },
        { name: 'Dark Ash', hex: '#3a3a3a' },
      ],
      image: 'images/product-hoodie-void.jpg',
      active: true,
      createdAt: '2026-12-12T15:00:00Z',
    },
    {
      id: 'sesh-hoodie-02',
      name: 'CONCRETE WASHED 500GSM HOODIE',
      category: 'Hoodies',
      isNewArrival: false,
      isBestSeller: true,
      description:
        'Vintage mineral-washed ash-charcoal heavyweight fleece hoodie with cord-free double hood, raw tonal seam accents, and heavyweight ribbed cuffs.',
      originalPrice: 13500,
      discountPercent: 10,
      salePrice: 12150,
      discountStart: '',
      discountEnd: '',
      sizes: ['M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Washed Charcoal', hex: '#444444' },
        { name: 'Ash Mist', hex: '#949494' },
        { name: 'Pitch Black', hex: '#0b0b0b' },
      ],
      image: 'images/product-hoodie-concrete.jpg',
      active: true,
      createdAt: '2026-12-15T14:20:00Z',
    },
    {
      id: 'sesh-custom-01',
      name: 'BESPOKE ATELIER CUSTOM TEE',
      category: 'Customized Shirts',
      isNewArrival: true,
      isBestSeller: false,
      description:
        'Crafted to order with your personal graphic, typography, or monogram on our signature 280gsm monochrome blank. Customize live in the Atelier below.',
      originalPrice: 6500,
      discountPercent: 0,
      salePrice: null,
      discountStart: '',
      discountEnd: '',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Pure Black', hex: '#0a0a0a' },
        { name: 'Optic White', hex: '#f4f4f4' },
        { name: 'Ash Grey', hex: '#888888' },
      ],
      image: 'images/product-custom-atelier.jpg',
      active: true,
      createdAt: '2026-12-18T10:00:00Z',
    },
  ];

  const DEFAULT_REVIEWS = [
    {
      id: 'rev-demo-1',
      customerName: 'Kavindu Perera',
      location: 'Colombo 07',
      rating: 5,
      comment:
        'The 500gsm Void Hoodie feels genuinely luxury-grade. Heavy drape, razor-clean monochrome finishing, and super smooth WhatsApp ordering.',
      productPurchased: 'VOID 500GSM DOUBLE-HOOD PULLOVER',
      avatar: '',
      isDemo: true,
      createdAt: '2026-12-10T10:00:00Z',
    },
    {
      id: 'rev-demo-2',
      customerName: 'Shehara Silva',
      location: 'Kandy',
      rating: 5,
      comment:
        'Ordered two Ash Wash Oversized Tees and a custom graphic tee for a shoot. The fabric thickness and collar structure stay sharp after washing.',
      productPurchased: 'ASH WASH DROP-SHOULDER TEE',
      avatar: '',
      isDemo: true,
      createdAt: '2026-12-14T14:30:00Z',
    },
    {
      id: 'rev-demo-3',
      customerName: 'Dilan Jayasuriya',
      location: 'Galle',
      rating: 5,
      comment:
        'Noir Structured Overshirt arrived within 48 hours. Minimalist packaging, zero loose threads, and looks straight out of an editorial lookbook.',
      productPurchased: 'NOIR STRUCTURED TWILL OVERSHIRT',
      avatar: '',
      isDemo: true,
      createdAt: '2026-12-19T18:15:00Z',
    },
    {
      id: 'rev-demo-4',
      customerName: 'Nethmi Fernando',
      location: 'Negombo',
      rating: 5,
      comment:
        'Used the Custom Studio to preview our minimal monochrome logo on the white tee before ordering via WhatsApp. Exact match to the live mockup.',
      productPurchased: 'BESPOKE ATELIER CUSTOM TEE',
      avatar: '',
      isDemo: true,
      createdAt: '2026-12-22T09:45:00Z',
    },
  ];

  const DEFAULT_ORDERS = [
    {
      id: 'ORD-SESH-1001',
      customerName: 'Kavindu Perera',
      contactNumber: '+94 77 123 4567',
      deliveryAddress: '42 Barnes Place',
      city: 'Colombo 07',
      notes: 'Evening delivery preferred',
      items: [
        {
          productId: 'sesh-hoodie-01',
          name: 'VOID 500GSM DOUBLE-HOOD PULLOVER',
          size: 'L',
          color: 'Void Black',
          quantity: 1,
          unitPrice: 10000,
          image: 'images/product-hoodie-void.jpg',
        },
      ],
      totalAmount: 10000,
      status: 'Confirmed',
      source: 'WhatsApp Checkout',
      isDemo: true,
      createdAt: '2026-12-24T11:20:00Z',
    },
    {
      id: 'ORD-SESH-1002',
      customerName: 'Shehara Silva',
      contactNumber: '+94 71 987 6543',
      deliveryAddress: '18 Peradeniya Road',
      city: 'Kandy',
      notes: 'Please confirm stock availability',
      items: [
        {
          productId: 'sesh-tee-01',
          name: 'OBSIDIAN 280GSM BOXY TEE',
          size: 'M',
          color: 'Obsidian Black',
          quantity: 2,
          unitPrice: 4000,
          image: 'images/product-tee-obsidian.jpg',
        },
      ],
      totalAmount: 8000,
      status: 'Pending Seller Confirmation',
      source: 'WhatsApp Checkout',
      isDemo: true,
      createdAt: '2026-12-28T16:45:00Z',
    },
  ];

  /**
   * Evaluates a product's pricing, active discount status, and discount schedule.
   */
  function evaluatePricing(product, nowDate) {
    const now = nowDate ? new Date(nowDate) : new Date();
    const originalPrice = Math.max(0, Number(product.originalPrice) || 0);
    const rawPct = Math.max(0, Math.min(95, Number(product.discountPercent) || 0));
    const hasSaleOverride =
      product.salePrice !== null &&
      product.salePrice !== undefined &&
      product.salePrice !== '' &&
      Number(product.salePrice) > 0 &&
      Number(product.salePrice) < originalPrice;

    let computedDiscountPct = rawPct;
    let computedSalePrice = originalPrice;

    if (hasSaleOverride) {
      computedSalePrice = Math.round(Number(product.salePrice));
      computedDiscountPct =
        originalPrice > 0
          ? Math.round(((originalPrice - computedSalePrice) / originalPrice) * 100)
          : 0;
    } else if (rawPct > 0) {
      computedSalePrice = Math.round(originalPrice * (1 - rawPct / 100));
    }

    const hasDiscountConfigured =
      originalPrice > 0 && computedSalePrice < originalPrice && computedDiscountPct > 0;

    let discountStatus = 'none';
    let isDiscountActive = false;

    if (hasDiscountConfigured) {
      const startOk = product.discountStart
        ? now >= new Date(`${product.discountStart}T00:00:00`)
        : true;
      const endOk = product.discountEnd
        ? now <= new Date(`${product.discountEnd}T23:59:59`)
        : true;

      if (!startOk) {
        discountStatus = 'scheduled';
      } else if (!endOk) {
        discountStatus = 'expired';
      } else {
        discountStatus = 'active';
        isDiscountActive = true;
      }
    }

    const finalPrice = isDiscountActive ? computedSalePrice : originalPrice;
    const effectiveDiscountPercent = isDiscountActive ? computedDiscountPct : 0;

    return {
      originalPrice,
      finalPrice,
      computedSalePrice,
      computedDiscountPct,
      effectiveDiscountPercent,
      hasDiscountConfigured,
      hasActiveDiscount: isDiscountActive,
      discountStatus,
      savings: Math.max(0, originalPrice - finalPrice),
    };
  }

  function formatPrice(amount) {
    const currency = (global.SESH_CONFIG && global.SESH_CONFIG.CURRENCY) || 'LKR';
    const num = Math.round(Number(amount) || 0);
    return `${currency} ${num.toLocaleString('en-US')}`;
  }

  function resolveAssetUrl(relativeOrAbsoluteUrl) {
    if (!relativeOrAbsoluteUrl) return '';
    if (
      /^https?:\/\//i.test(relativeOrAbsoluteUrl) ||
      /^data:/i.test(relativeOrAbsoluteUrl) ||
      /^blob:/i.test(relativeOrAbsoluteUrl)
    ) {
      return relativeOrAbsoluteUrl;
    }

    const cfgBase = global.SESH_CONFIG && global.SESH_CONFIG.SITE_BASE_URL;
    if (cfgBase) {
      return cfgBase.replace(/\/+$/, '') + '/' + relativeOrAbsoluteUrl.replace(/^\/+/, '');
    }

    if (typeof window !== 'undefined' && window.location) {
      try {
        return new URL(relativeOrAbsoluteUrl, window.location.href).href;
      } catch (e) {
        return relativeOrAbsoluteUrl;
      }
    }
    return relativeOrAbsoluteUrl;
  }

  global.SeshData = {
    CATEGORIES,
    PRODUCT_BASE_CATEGORIES,
    DEFAULT_PRODUCTS,
    DEFAULT_REVIEWS,
    DEFAULT_ORDERS,
    evaluatePricing,
    formatPrice,
    resolveAssetUrl,
  };
})(window);
