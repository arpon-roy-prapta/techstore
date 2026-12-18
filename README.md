# TechStore

Electronics e-commerce platform (university project) with a **Smart PC Builder**.

- `client/`: Next.js (App Router) + TypeScript + Tailwind CSS, port 3000
- `server/`: Express + TypeScript + Socket.io + Prisma (PostgreSQL on Neon), port 5000

## First-time setup

1. Create `server/.env` from `server/.env.example` (Neon `DATABASE_URL` and `DIRECT_URL`).
2. Optional: create `client/.env.local` from `client/.env.example`.
3. From the project root:

```powershell
npm install
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The status card should say **API online, Database: connected**.

## Demo data

`npm run db:seed` loads 80 products (phones, laptops, PC parts, accessories), 15 brands,
categories with subcategories, sample orders, reviews, chats and a saved PC build.
All demo accounts use the password `Test@1234`:

| Email | Role |
| --- | --- |
| admin@test.com | Admin / customer support |
| seller@test.com | Seller "TechHub BD" (PC parts) |
| seller2@test.com | Seller "Gadget Galaxy" (phones, accessories) |
| seller3@test.com | Seller "Laptop Point" (laptops) |
| customer@test.com | Customer with orders, reviews, wishlist, cart and a PC build |
| customer2@test.com | Customer with a pending "Become a seller" application |
| customer3@test.com | Extra customer |

## Authentication in short

- Login sets an httpOnly cookie holding a JWT (7 days). Passwords are hashed with bcrypt.
- The browser calls `/api/...` on the website; `client/next.config.ts` forwards it to Express.
- API routes are protected by `requireAuth` and `requireRole(...)` in `server/src/middleware/auth.ts`.
- Pages are protected by `client/proxy.ts` (fast redirect) and `client/components/RequireRole.tsx`.
- Login is rate-limited: 5 failed attempts per email per 15 minutes.

## Catalog, search and filters in short

- `GET /api/products` lists products. Every filter is a URL parameter, so a filtered page can be shared:
  `q`, `category`, `brand` (comma list), `minPrice`, `maxPrice`, `rating`, `inStock=1`, `onSale=1`,
  `sort` (newest, price_asc, price_desc, rating), `page`, and spec filters `f_<key>=a,b`
  (for example `/products?category=laptops&f_ram_gb=16`).
- Which spec filters a category has is set by its `specFields` in `server/prisma/seed-data/catalog.ts`.
- `GET /api/products/filters` gives the options and counts for the sidebar, `GET /api/products/suggest`
  feeds the navbar search box, and `GET /api/home` feeds the home page (both cached for 60 seconds).

## Scripts (run from the root)

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the website together |
| `npm run dev:server` | Starts only the API (http://localhost:5000) |
| `npm run dev:client` | Starts only the website (http://localhost:3000) |
| `npm run db:migrate` | Applies schema changes to the database |
| `npm run db:studio` | Opens Prisma Studio to browse the tables |
| `npm run db:seed` | Wipes the database and loads demo data (safe to re-run) |
| `npm run build` | Production build of both apps |
