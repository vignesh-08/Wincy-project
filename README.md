# WISHE CLOSET

A boutique fashion storefront and admin studio built with Next.js App Router, React, TypeScript, Tailwind CSS 4, Framer Motion, Lucide, and Supabase. Currency is INR (₹), and the primary checkout handoff is WhatsApp.

## What is included

- Responsive boutique home page, searchable collection, category/size/price filters, sorting, product detail pages, image gallery, size guide, related products, wishlist, and a stock-aware shopping bag.
- WhatsApp order links contain customer delivery details, product SKU, selected size/colour, quantity, unit and total prices, product URL, and image URL. A WhatsApp handoff is an inquiry, not a confirmed or paid order.
- Admin studio with product CRUD, image upload (Supabase Storage when connected), size-level inventory adjustment, categories, inquiry tracking, settings, stock alerts, and overview metrics.
- Customer account screens for Supabase sign-up/sign-in and email password recovery.
- Supabase SQL migration with profile roles, catalog, variant inventory, wishlists, carts, inquiry items, settings, reviews, coupons, audit history, storage policies, and Row Level Security.
- A browser-local preview mode with sample products so the interface can be explored before connecting a Supabase project.

## Run locally

1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add a Supabase project URL and anon/public key to enable shared catalog, account authentication, admin protection, and Storage uploads. Set the WhatsApp business number with country code and digits only.
4. Apply `supabase/migrations/202603160001_initial_schema.sql` to the Supabase project.
5. Register the administrator through Supabase Auth, then promote that user from the Supabase SQL editor using the bootstrap SQL comment at the end of the migration. Do not expose a service-role key in the browser.
6. Run `npm run dev`, then open `http://localhost:3000`.

Without Supabase keys, the store and admin use browser-local demo persistence. It is not secure multi-user storage and is not suitable for production. The production `/admin` route is unavailable until Supabase is configured. The sample catalog is seeded in the browser demo; a connected database starts with the records inserted by administrators.

## Supabase / deployment notes

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are public client configuration. Row Level Security is required and enabled in the migration.
- Admin routes and product mutation APIs verify the signed-in user and `profiles.role = 'admin'` on the server. Admin promotion is intentionally a trusted manual bootstrap step.
- The `product-images` bucket accepts public image reads; only administrators may upload, update, or delete objects.
- Configure the same environment variables in the Vercel project. Set `NEXT_PUBLIC_SITE_URL` to the deployed origin for password-reset redirects.
- WhatsApp does not attach an external product image in prefilled chats; the message includes a clickable image URL and product page URL.
- This project does not collect payments. Admins must confirm WhatsApp inquiries manually before treating them as orders or sales.

## Scripts

- `npm run dev` — local development server
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript checks
- `npm run build` — production build

## Project layout

- `src/app` — storefront, product, account, admin, and API routes
- `src/components` — storefront, cart, shared state, and admin workspace
- `src/lib` — catalog types, validation, Supabase clients, and store configuration
- `supabase/migrations` — database schema and RLS policies

Product and fashion photography currently use remote Unsplash image URLs as sample content. Replace sample copy and image assets with brand-approved materials before launch.