/**
 * SESH ONLINE - Public Application Configuration
 *
 * SECURITY NOTICE:
 * - Never place Supabase `service_role` keys, database passwords, or admin
 *   credentials inside this file. Only the public `SUPABASE_URL` and
 *   public `SUPABASE_ANON_KEY` (protected by Row Level Security) belong here.
 * - Leave SUPABASE_URL and SUPABASE_ANON_KEY empty to run in clearly-labelled
 *   local Demo Mode (localStorage only).
 */
window.SESH_CONFIG = {
  BRAND_NAME: 'SESH ONLINE',
  BRAND_TAGLINE: 'WEAR YOUR IDENTITY.',
  CURRENCY: 'LKR',

  // WhatsApp & Social Channels
  WHATSAPP_NUMBER: '94741601003',
  WHATSAPP_DISPLAY: '+94 74 160 1003',
  WHATSAPP_CHANNEL_URL: 'https://whatsapp.com/channel/0029VahdZhAKrWQpmiPTSz0f',
  INSTAGRAM_URL: 'https://www.instagram.com/reel/DX17KttTFVx/?lqvp=OG9renc2dDgxM2Y5',

  // Optional WhatsApp Business Cloud API Backend Proxy (for server-side media attachments)
  // Example: 'https://your-project.supabase.co/functions/v1/send-whatsapp-order'
  WHATSAPP_CLOUD_API_ENDPOINT: '',

  // Supabase Public Configuration (safe for client when RLS policies are enabled)
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  // Maps admin username (e.g. "Sesh2026") to a Supabase Auth email without hardcoding credentials
  ADMIN_AUTH_DOMAIN: 'admin.seshonline.local',

  // Supabase Storage Buckets
  STORAGE_BUCKETS: {
    PRODUCTS: 'product-images',
    CUSTOM_ARTWORK: 'custom-artwork',
    REVIEWS: 'review-avatars',
  },

  // Optional canonical site URL for absolute product image URLs in WhatsApp messages.
  // Leave blank to resolve dynamically from window.location (works automatically on GitHub Pages).
  SITE_BASE_URL: '',
};
