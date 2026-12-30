# SESH ONLINE — Luxury Monochrome Streetwear E-Commerce

**Brand Tagline:** `WEAR YOUR IDENTITY.`

A responsive, animated monochrome streetwear e-commerce storefront, custom shirt design atelier, direct WhatsApp ordering platform, and secure admin dashboard built with **HTML5, CSS3, Vanilla JavaScript, GSAP, Lucide Icons, and Supabase**.

---

## Project Structure

```text
├── index.html                 # Main storefront (Intro, Hero, Online Store, Custom Studio, Reviews)
├── style.css                  # Monochrome design system (Black, White, Ash Grey, Dark Grey, Light Grey)
├── script.js                  # Storefront, animations, cart persistence, WhatsApp checkout, customizer
├── contact.html               # Dedicated Contact Us page (+94 74 160 1003, Channel, Instagram, Form)
├── admin.html                 # Admin Dashboard Portal (Login, Products, Discounts, Orders, Reviews, Stats)
├── admin.css                  # Admin dashboard styles
├── admin.js                   # Admin dashboard CRUD & Supabase Auth logic
├── assets/
│   ├── config.js              # Public configuration (WhatsApp, Supabase URL/Anon Key, storage buckets)
│   ├── config.example.js      # Safe configuration template
│   ├── sesh-mark.svg          # Vector SESH wordmark fallback & favicon
│   ├── store-data.js          # Default monochrome catalog, discount pricing calculator & demo reviews
│   ├── supabase-client.js     # Unified backend adapter (Supabase live mode + localStorage Demo Mode)
│   └── supabase-schema.sql    # Database schema, Row Level Security (RLS), & Storage policies
├── images/
│   ├── sesh-logo.jpg          # SESH brand logo
│   ├── hero-editorial.jpg     # Full-screen hero campaign photography
│   └── product-*.jpg          # Monochrome streetwear studio photography
├── .gitignore
└── README.md
```

---

## Local Installation & Preview

Because the site uses static HTML, CSS, and Vanilla JavaScript with relative asset paths, no bundler or build step is required.

1. Clone or download this repository.
2. Serve the root folder with any static HTTP server (so browser ES/storage features and relative paths work identically to GitHub Pages):
   - **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
   - **Node.js:** Run `npx serve .` in the project directory.
   - **Python:** Run `python -m http.server 8080`.
3. Open `http://localhost:8080` (or the printed local port) in your browser.

---

## Demo Mode vs. Live Cloud Mode

Out of the box (when `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `assets/config.js` are blank), **SESH ONLINE** runs in **Demo Mode**:

- Products, discounts, orders, and reviews are stored locally in the visitor's browser via `localStorage` and synchronized across tabs (`BroadcastChannel`).
- **Important:** Demo Mode data is local to one browser/device and is not shared between customers or across devices.
- Demo customer reviews and demo orders are clearly labelled as sample data until replaced in the Admin Dashboard or connected to Supabase.
- For Customized Shirts in Demo Mode, live garment previews work locally without relying on temporary `blob:` URLs; customers are reminded to attach their artwork image directly inside WhatsApp chat unless Supabase Cloud Storage is configured.

---

## Supabase Configuration (Production Database, Storage & Admin Auth)

Follow these steps to enable shared database storage, public artwork/product image hosting, and secure admin authentication:

### 1. Create a Supabase Project
1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor** in the Supabase Dashboard, paste the contents of `assets/supabase-schema.sql`, and run it. This creates:
   - Tables: `admin_users`, `products`, `reviews`, `orders`
   - Strict **Row Level Security (RLS)** policies ensuring public users can only browse active products/reviews and submit new `Pending Seller Confirmation` orders, while only authorized admins can create/edit/delete products, discounts, reviews, and order statuses.
   - Public Storage buckets: `product-images`, `custom-artwork`, and `review-avatars`.

### 2. Configure the Initial Admin Account Securely (`Sesh2026`)
> **Security Rule:** Never hardcode admin passwords or Supabase `service_role` keys in HTML, JavaScript, or GitHub commits.

1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Set Email to:
   ```text
   sesh2026@admin.seshonline.local
   ```
   *(This matches `ADMIN_AUTH_DOMAIN: 'admin.seshonline.local'` in `assets/config.js`, allowing you to sign in on `admin.html` using Username `Sesh2026`.)*
3. Set your secure admin password (initial setup password: `Sesh@2026` — you may change it anytime inside Supabase Auth) and check **Auto Confirm User**.
4. Copy the newly created user's **UUID** (`id`), then run the following in **SQL Editor**:
   ```sql
   INSERT INTO public.admin_users (user_id, username)
   VALUES ('PASTE-USER-UUID-HERE', 'Sesh2026');
   ```
5. To seed the initial products and reviews into Supabase, you may also insert records or add them directly from `admin.html` once signed in.

### 3. Connect `assets/config.js`
1. Go to **Project Settings → API** in Supabase.
2. Copy your **Project URL** and **anon / public key** (never the `service_role` secret key).
3. Update `assets/config.js`:
   ```js
   SUPABASE_URL: 'https://your-project-ref.supabase.co',
   SUPABASE_ANON_KEY: 'your-public-anon-key',
   ```

---

## Optional WhatsApp Business Cloud API Integration

Standard `https://wa.me/94741601003?text=...` links cannot attach binary image files automatically, so **SESH ONLINE** embeds direct public image URLs for every ordered product and uploaded custom shirt design.

If you later want automatic WhatsApp media attachment delivery via the **WhatsApp Business Cloud API**, deploy a secure backend endpoint or Supabase Edge Function (keeping your Meta Cloud API token server-side in environment secrets) and set its URL in `assets/config.js`:

```js
WHATSAPP_CLOUD_API_ENDPOINT: 'https://your-project-ref.supabase.co/functions/v1/send-whatsapp-order',
```

---

## GitHub Hosting & GitHub Pages Deployment

1. Initialize a Git repository and push all project files (never commit `.env` or secret keys):
   ```bash
   git init
   git add .
   git commit -m "Deploy SESH ONLINE e-commerce storefront"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/sesh-online.git
   git push -u origin main
   ```
2. On GitHub, open your repository **Settings → Pages**.
3. Under **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)`
4. Click **Save**. Your live site will publish at `https://YOUR-USERNAME.github.io/sesh-online/`.
5. All paths (`index.html`, `contact.html`, `admin.html`, `images/*`, `assets/*`) are relative, so storefront links and WhatsApp product image URLs resolve automatically under your GitHub Pages domain.
