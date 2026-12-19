# TechStore


TechStore is live: https://techstore-nine-opal.vercel.app


An electronics marketplace (phones, laptops, PC parts, accessories) built as a university project.
Approved sellers list products, customers buy them, and an admin runs the platform and acts as customer support.
The planned headline feature is a **Smart PC Builder** (see [Project status](#project-status)).

> Screenshots: add images to `docs/screenshots/` and link them below.
>
> | Home | Product page | Cart & checkout |
> | --- | --- | --- |
> | _![Home](docs/screenshots/home.png)_ | _![Product](docs/screenshots/product.png)_ | _![Checkout](docs/screenshots/checkout.png)_ |
>
> | Seller dashboard | Admin dashboard | Live chat |
> | --- | --- | --- |
> | _![Seller](docs/screenshots/seller.png)_ | _![Admin](docs/screenshots/admin.png)_ | _![Chat](docs/screenshots/chat.png)_ |

## Features

**Customers**
- Register, log in, edit profile, change password, saved delivery addresses
- Browse, search (with suggestions) and filter products: category, brand, price, rating, in stock, on sale, and spec filters that change per category; sort and paginate; filter state lives in the URL
- Product page: gallery with zoom, variant picker (colour/storage), spec table, warranty, reviews, related products
- Compare up to 3 products from the same category with differences highlighted
- Cart and wishlist stored in the database; delivery is free above 5000 BDT, otherwise 100 BDT
- Checkout with Cash on Delivery or a **simulated** payment (card, bKash, Nagad) and a PDF invoice
- Order tracking with a status timeline; cancel before shipping (stock goes back)
- Reviews (only after a delivered order, shown as "Verified purchase")
- Real-time chat with sellers ("Ask the seller") and admin support ("Get help" on an order)

**Sellers** (approved by an admin)
- Dashboard: total sales, orders, pending orders, best sellers, 30-day sales chart
- Add/edit/delete products with variants, per-category specs, PC compatibility fields, Cloudinary image upload, stock and low-stock warnings
- See orders for their products and update the status with a note; answer customer chats

**Admin**
- Overview statistics, approve/reject seller applications
- Manage users (block/unblock), categories and brands, view and update every order
- Support inbox for customer chats

## Tech stack

| Part | Technology |
| --- | --- |
| Website (`client/`) | Next.js 16 (App Router), TypeScript, Tailwind CSS |
| API (`server/`) | Node.js, Express 5, TypeScript, Socket.io |
| Database | PostgreSQL on Neon, Prisma 7 ORM |
| Auth | JWT in httpOnly cookies, bcrypt |
| Validation / security | Zod, Helmet, CORS, express-rate-limit |
| Images | Cloudinary |
| Tests | Vitest |
| Hosting | Vercel (website), Render (API), Neon (database) |

## Setup (local)

Requirements: Node.js 24 and a free [Neon](https://neon.tech) database (and a Cloudinary account for image uploads).

1. Install: `npm install` (from the project root)
2. Create `server/.env` from `server/.env.example` and fill in `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` (48+ random characters) and the `CLOUDINARY_*` keys. Never commit this file.
3. Optional: create `client/.env.local` from `client/.env.example`.
4. Create the tables and the demo data:

```powershell
npm run db:migrate
npm run db:seed
```

5. Start both apps:

```powershell
npm run dev
```

Open http://localhost:3000 (website) and http://localhost:5000/api/health (API).

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the website together |
| `npm run db:migrate` | Applies schema changes |
| `npm run db:seed` | Wipes the database and loads demo data (safe to re-run) |
| `npm run db:images` | Puts the real product photos on products that still show placeholders (changes only images, safe on the live database) |
| `npm run db:studio` | Browse the tables in Prisma Studio |
| `npm test -w server` | Runs all 63 tests (`npm run test:unit -w server` for the fast ones) |
| `npm run build` | Production build of both apps |

## Demo accounts

All use the password `Test@1234`.

| Email | Role |
| --- | --- |
| admin@test.com | Admin / customer support |
| seller@test.com | Seller "TechHub BD" (PC parts) |
| seller2@test.com | Seller "Gadget Galaxy" (phones, accessories) |
| seller3@test.com | Seller "Laptop Point" (laptops) |
| customer@test.com | Customer with orders, reviews, wishlist and chats |
| customer2@test.com | Customer with a pending "Become a seller" application |
| customer3@test.com | Extra customer |

## Test payments (simulated, no real money)

The checkout page is clearly labelled "Demo payment". Nothing is charged and card numbers are never stored.

| Method | Input | Result |
| --- | --- | --- |
| Card | `4242 4242 4242 4242`, any future expiry (MM/YY), any 3-digit CVV | Success |
| Card | `4000 0000 0000 0002` | Declined |
| bKash / Nagad | any valid mobile number, OTP `123456` | Success |
| bKash / Nagad | any other OTP | Wrong OTP |
| Cash on Delivery | no details | Order placed, paid on delivery |

## Project status

| Area | Status |
| --- | --- |
| Accounts, catalog, product page, compare, cart, wishlist, checkout, orders, chat, reviews, seller and admin tools | Done |
| Security hardening, error pages, loading states, tests, deployment guide | Done |
| **Smart PC Builder** | **Partly done.** The five compatibility rules are written and unit tested (`server/src/utils/pcCompatibility.ts`), the database tables (`PcBuild`, `PcBuildItem`) and the compatibility data on PC parts exist, and the seed contains deliberate conflicts. The **builder page, the saved-builds API and "add whole build to cart" are not built yet** (`/pc-builder` shows a "coming soon" page). |

## More documentation

- [`docs/REPORT_NOTES.md`](docs/REPORT_NOTES.md): architecture, ER diagram, API list, requirements table, security, testing, future work
- [`SECURITY.md`](SECURITY.md): security measures
- [`TESTING.md`](TESTING.md): test summary
- [`DEPLOYMENT.md`](DEPLOYMENT.md): deploying to Vercel, Render and Neon
- [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md): source, author and licence of every product photo

This is a university project.
