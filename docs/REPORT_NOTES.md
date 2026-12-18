# TechStore: report notes

## 1. System architecture

```mermaid
flowchart LR
  B[Browser] -->|pages + /api/*| V[Vercel: Next.js website]
  V -->|/api/* forwarded by next.config.ts| R[Render: Express API]
  B -.->|live chat WebSocket, socket ticket| R
  R -->|Prisma + pg adapter| N[(Neon PostgreSQL)]
  R -->|image upload| C[Cloudinary]
  B -->|resized product images| C
```

**Three tiers, deployed separately** (scalability goal):

| Tier | Technology | Job |
| --- | --- | --- |
| Presentation | Next.js 16 App Router, TypeScript, Tailwind | Pages, forms, role-based navigation, toasts, loading states |
| Application | Express 5, TypeScript, Socket.io | Business rules, validation, authentication, rate limits |
| Data | PostgreSQL (Neon) through Prisma 7 | Storage, indexes, transactions |

**How a request flows:** the browser calls `/api/...` on the website's own address. `next.config.ts` forwards it to Express. This makes the login cookie a first-party cookie, so `sameSite=lax` is enough. Inside Express the order is: `apiLimiter` -> Helmet/CORS -> route -> `requireAuth` -> `requireRole` -> `validateBody` (Zod) -> controller -> service (business logic + Prisma) -> JSON. Errors pass through one `errorHandler` that returns friendly messages and logs unexpected ones.

**Layering on the server** (`server/src`): `routes` (URLs and middleware order), `controllers` (read the request, call a service, send the response), `services` (the real logic and database access), `validators` (Zod schemas), `middleware`, `utils` (pricing, order status rules, PC rules, cache, JWT, Cloudinary), `sockets`.

**Real-time chat:** messages are sent and read through normal REST endpoints (validated, rate limited, saved). Socket.io only *pushes* events (`message:new`, `conversation:read`, `typing`) to rooms `user:<id>` and `admins`. Sockets authenticate with the cookie, or in production with a 60-second single-purpose "socket ticket" (a JWT with `purpose: "socket"` that `verifyToken` refuses as a login).

**Key design decisions**
- One order per seller: a checkout with items from two sellers creates two orders sharing a `checkoutId`; the delivery fee is on the first.
- Every product has at least one variant; price and stock live on the variant, while `minPrice`, `avgRating` and `reviewCount` are cached on the product for fast filtering and sorting.
- Category-specific specs are JSON on the product; PC compatibility fields (`socket`, `ramType`, ...) are real columns so they can be indexed and filtered.
- Order items copy product title, SKU and price at purchase time, so history stays correct if a product changes or is deleted (`productId`/`variantId` become null).
- Money is stored as `Decimal`, never floats.

## 2. ER diagram

```mermaid
erDiagram
  USER ||--o{ ADDRESS : has
  USER ||--o| SELLER_PROFILE : "is a seller"
  USER ||--o| CART : owns
  USER ||--o{ WISHLIST_ITEM : saves
  USER ||--o{ REVIEW : writes
  USER ||--o{ ORDER : "places (customer)"
  USER ||--o{ CONVERSATION : "starts (customer)"
  USER ||--o{ MESSAGE : sends
  USER ||--o{ PC_BUILD : saves
  SELLER_PROFILE ||--o{ PRODUCT : lists
  SELLER_PROFILE ||--o{ ORDER : "fulfils"
  CATEGORY ||--o{ CATEGORY : "has subcategories"
  CATEGORY ||--o{ PRODUCT : groups
  BRAND ||--o{ PRODUCT : makes
  PRODUCT ||--|{ PRODUCT_VARIANT : "has options"
  PRODUCT ||--o{ PRODUCT_IMAGE : shows
  PRODUCT ||--o{ REVIEW : receives
  PRODUCT ||--o{ WISHLIST_ITEM : "saved in"
  PRODUCT ||--o{ PC_BUILD_ITEM : "used in"
  PRODUCT ||--o{ ORDER_ITEM : "sold as"
  CART ||--o{ CART_ITEM : contains
  PRODUCT_VARIANT ||--o{ CART_ITEM : "added as"
  PRODUCT_VARIANT ||--o{ ORDER_ITEM : "sold as"
  ORDER ||--|{ ORDER_ITEM : contains
  ORDER ||--o| PAYMENT : "paid by"
  ORDER ||--o{ ORDER_STATUS_HISTORY : "tracked in"
  ORDER ||--o{ CONVERSATION : "support about"
  CONVERSATION ||--o{ MESSAGE : holds
  PC_BUILD ||--o{ PC_BUILD_ITEM : "has parts"

  USER {
    string id PK
    string email UK
    string passwordHash
    enum role "CUSTOMER SELLER ADMIN"
    boolean isActive
  }
  PRODUCT {
    string id PK
    string slug UK
    string title
    json specs
    enum pcSlot
    string socket
    string ramType
    decimal minPrice
    decimal avgRating
    int reviewCount
  }
  PRODUCT_VARIANT {
    string id PK
    string sku UK
    decimal price
    decimal discountPrice
    int stock
  }
  ORDER {
    string id PK
    string orderNumber UK
    string checkoutId
    enum status "PENDING to DELIVERED or CANCELLED"
    decimal total
  }
  PAYMENT {
    string id PK
    enum method
    string transactionId
    decimal amount
    enum status
  }
```

Each table and why it exists:

| Table | Purpose |
| --- | --- |
| `User`, `Address` | Accounts with a role, saved delivery addresses |
| `SellerProfile` | Shop name and approval status (PENDING / APPROVED / REJECTED) |
| `Category` (self-link), `Brand` | Catalog structure; category holds the spec-filter definition |
| `Product`, `ProductVariant`, `ProductImage` | What is sold: specs JSON, PC fields, options with price/stock, images |
| `Review` | One review per user per product (unique pair) |
| `Cart`, `CartItem`, `WishlistItem` | Saved baskets (database-backed) |
| `Order`, `OrderItem`, `OrderStatusHistory` | Purchases, price snapshots, every status change with note and who made it |
| `Payment` | Only method, transaction ID, amount, status; never card data |
| `Conversation`, `Message` | Buyer-seller and buyer-support chats, optionally about a product or order |
| `PcBuild`, `PcBuildItem` | Saved PC builds (tables exist; the feature using them is not built yet) |

## 3. API endpoints

All paths start with `/api`. Auth: **G** guest, **U** any logged-in user, **S** shopper (customer or seller), **C** customer, **SE** approved seller, **A** admin.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | G | API and database status |
| GET | `/home` | G | Home page sections (cached) |
| GET | `/categories` | G | Category tree for the navbar |
| POST | `/auth/register` | G | Create an account (rate limited) |
| POST | `/auth/login` | G | Log in (rate limited per e-mail) |
| POST | `/auth/logout` | G | Clear the cookie |
| GET | `/auth/me` | G | Current user, or `null` |
| PATCH | `/users/me` | U | Edit name and phone |
| PATCH | `/users/me/password` | U | Change password |
| GET/POST | `/users/me/addresses` | U | List / add addresses |
| PUT/DELETE | `/users/me/addresses/:id` | U | Edit / delete an address |
| PATCH | `/users/me/addresses/:id/default` | U | Make an address the default |
| GET | `/products` | G | List with search, filters, sort, pages |
| GET | `/products/filters` | G | Filter options and counts |
| GET | `/products/suggest` | G | Search suggestions |
| GET | `/products/compare` | G | Compare up to 3 products |
| GET | `/products/:slug` | G | Product detail with related products |
| GET | `/products/:slug/reviews` | G | Reviews (paged) |
| GET | `/products/:slug/my-review` | S | Can I review? My review |
| PUT/DELETE | `/products/:slug/review` | S | Save / delete my review (delivered buyers only) |
| GET | `/cart`, `/cart/count` | S / U | Cart with totals / item count |
| POST | `/cart/items` | S | Add an item |
| PATCH/DELETE | `/cart/items/:id` | S | Change quantity / remove |
| GET | `/wishlist`, `/wishlist/ids` | S | Saved products |
| POST | `/wishlist` | S | Save a product |
| POST | `/wishlist/:productId/move-to-cart` | S | Move to the cart |
| DELETE | `/wishlist/:productId` | S | Remove |
| POST | `/checkout/pay` | S | Pay and create the order(s) (payment limiter) |
| GET | `/checkout/:checkoutId` | S | Confirmation data |
| GET | `/checkout/:checkoutId/invoice` | S | PDF invoice |
| GET | `/orders`, `/orders/:id` | S | My orders |
| POST | `/orders/:id/cancel` | S | Cancel before shipping |
| POST | `/seller/apply` | C | "Become a seller" application |
| GET | `/seller/application` | U | My application status |
| GET | `/seller/dashboard`, `/seller/stats` | SE | Product/stock numbers; sales stats and chart |
| GET | `/seller/form-options` | SE | Categories, brands and spec forms |
| GET/POST | `/seller/products` | SE | List own / create product |
| GET/PUT/DELETE | `/seller/products/:id` | SE | Read / update / delete (hide if ever ordered) |
| GET | `/seller/stock` | SE | Stock list |
| PATCH | `/seller/variants/:id/stock` | SE | Set stock |
| POST | `/seller/uploads` | SE | Upload images to Cloudinary |
| GET | `/seller/orders`, `/seller/orders/:id` | SE | Orders containing my products |
| PATCH | `/seller/orders/:id/status` | SE | Move the order one step, with a note |
| GET | `/admin/stats` | A | Overview numbers and chart |
| GET/PATCH | `/admin/sellers`, `/admin/sellers/:id` | A | List / approve or reject applications |
| GET/PATCH | `/admin/users`, `/admin/users/:id` | A | Search users / block or unblock |
| GET/POST | `/admin/categories` | A | List / create |
| PUT/DELETE | `/admin/categories/:id` | A | Rename or move / delete (only if empty) |
| GET/POST | `/admin/brands` | A | List / create |
| PUT/DELETE | `/admin/brands/:id` | A | Rename / delete (only if empty) |
| GET | `/admin/orders`, `/admin/orders/:id` | A | Every order |
| PATCH | `/admin/orders/:id/status` | A | Update any order's status |
| GET | `/chat/socket-ticket` | U | Short-lived ticket for the WebSocket |
| GET | `/chat/unread-count` | U | Unread badge number |
| POST | `/chat/product/:productId` | S | Open a chat with the product's seller |
| POST | `/chat/order/:orderId` | S | Open a support chat about an order |
| GET | `/chat/conversations`, `/chat/conversations/:id` | U | My conversations |
| GET | `/chat/conversations/:id/messages` | U | Messages (older pages with `before`) |
| POST | `/chat/conversations/:id/messages` | U | Send a message (message limiter) |
| POST | `/chat/conversations/:id/read` | U | Mark as read |

Socket.io events (server to browser): `message:new`, `conversation:read`, `typing` (the browser also sends `typing`).

## 4. Requirements and how they are met

### Functional

| Requirement | How it is met |
| --- | --- |
| User accounts (customer, admin/seller) | Register/login/logout, bcrypt + JWT cookie, profile and addresses, "Become a seller" with admin approval, three roles enforced by `requireRole` |
| Product catalog: browse, search, filter | `/products` with search (name, model, brand, category), filters (category, brand, price, rating, stock, sale, per-category specs), sort, pagination, URL state |
| Shopping cart | Database-backed cart; quantity never above stock; subtotal, discount, delivery, total from one function (`utils/pricing.ts`) |
| Checkout and payment | Address, method, review, pay; simulated gateway (card, bKash, Nagad, cash on delivery); order created and stock reduced only after payment succeeds; PDF invoice. Real gateways are out of scope; the design keeps the payment table to method, transaction ID, amount and status |
| Order tracking | Orders list and timeline; status history saved on every change; cancel before shipping restocks items |
| Product management | Sellers create, edit, hide/delete products, variants, images, stock with low-stock warnings; admins manage categories and brands |
| Messaging service | Socket.io real-time chat: product chats with sellers, order chats with support, typing, read status, unread badges |
| Headline feature | See section 5 |

### Non-functional

| Requirement | How it is met |
| --- | --- |
| Performance (under 2 s) | Indexes on every filter and foreign key, trigram indexes for text search, pagination, in-memory caching of home/lists/details, Cloudinary image resizing with `next/image`, partial prerendering. API calls measured at 100-440 ms cold and 1-3 ms cached; a full-page load test was **not** run |
| Security | See section 6 |
| Usability | Mobile-first Tailwind layouts, every page checked at 375 px with no horizontal overflow, loading skeletons, empty states, toasts, friendly errors, 404 and error pages |
| Reliability | Central error handler, graceful messages, transactions for orders and stock, health endpoint, Neon backups and restore, `onDelete` rules that keep history |
| Scalability | Separate website, API and database; stateless API (JWT) so more instances can run; indexed queries; the in-memory cache is per instance and could move to Redis |

## 5. Headline feature: Smart PC Builder

**Goal:** customers pick one part per slot (CPU, motherboard, RAM, GPU, storage, PSU, case); later slots show only compatible parts, conflicts show clear warnings, with live price and wattage, saved builds and "add the whole build to cart".

**What is built today**
- The five compatibility rules in **one commented file**, `server/src/utils/pcCompatibility.ts`, as pure functions, with 27 unit tests:
  1. CPU socket = motherboard socket
  2. RAM type = motherboard RAM type
  3. Motherboard form factor is supported by the case
  4. GPU length <= case's maximum GPU length
  5. PSU watts >= (CPU TDP + GPU TDP + 100) x 1.3
- `checkBuild` returns every conflict with a plain-English message; `isCompatible` answers "can this part be added?" (this is what filters the slots); `requiredPsuWatts` and `estimatedWatts` give the power numbers.
- Data model: PC parts carry `pcSlot`, `socket`, `ramType`, `formFactor`, `tdpWatts`, `gpuLengthMm`, `psuWatts`, `caseMaxGpuMm`, `supportedFormFactors` (indexed); sellers fill these in the product form; `PcBuild` and `PcBuildItem` tables exist.
- Seed data covers both AM5/DDR5 and LGA1700/DDR4 setups plus deliberate conflicts (for example a DDR5 LGA1700 board, small cases that reject ATX boards or long GPUs, a 550 W PSU that is too small).

**What is NOT built yet (be honest in the report):** the `/pc-builder` page (it shows a "coming soon" placeholder), the API for fetching compatible parts per slot and for saving builds, the live total/wattage panel, and "add whole build to cart". The home page banner links to the placeholder.

## 6. Security measures

Full list in `SECURITY.md`. Summary:
- **Passwords:** bcrypt hashes; never returned by the API.
- **Sessions:** JWT in an httpOnly, secure (production), sameSite=lax cookie; blocked users are rejected on every request; role re-read from the database.
- **Authorization:** `requireAuth` + `requireRole` on every protected route; data scoped to its owner in services (404 for others); admins cannot block themselves or other admins.
- **Validation:** Zod on every body and query; Prisma parameterized queries; 1 MB body limit; uploads checked by type, size and real file signature.
- **Network:** Helmet (CSP, HSTS, no-sniff, frame protection), Next.js security headers, CORS limited to the client URL, HTTPS on Vercel and Render.
- **Rate limits:** whole API 600/min/IP; login 5 failed/15 min per e-mail; register 10/hour; password change, payments, chat messages and uploads each limited.
- **Payments and secrets:** no card numbers, CVV or OTP stored; secrets only in git-ignored `.env`; unexpected errors never leak stack traces.

## 7. Testing summary

Full table in `TESTING.md`. **63 tests, all passing** (Vitest):
- 36 unit tests: PC Builder rules (27), cart totals and delivery charge (9).
- 27 API tests on the real app and database: register/login (8), role protection (5), placing an order and stock (6), failed payment (3), cancelling (5). Tests create and delete their own data (`TEST_DATABASE_URL` can point to a separate Neon branch).
- Manual checks: every page at phone width as guest, customer, seller and admin; ~45 scripted security and role checks earlier in development.
- Not done: automated browser (end-to-end) tests, a full-page load test, and tests for chat and the admin panel beyond manual and script checks.

## 8. Future work
1. **Finish the PC Builder:** slot-by-slot page, compatible-part API, live price and wattage, saved builds, add-all-to-cart (the rules, tables and demo data are ready).
2. Real payment gateway (for example SSLCommerz, bKash API) with webhooks.
3. E-mail or SMS notifications (order status, password reset, seller approval); e-mail verification.
4. Redis for caching and rate limits so several API instances share them; background jobs.
5. Search upgrade (typo tolerance, relevance ranking) with PostgreSQL full text or a search service.
6. Seller payouts and commission, refunds and returns workflow, coupons.
7. End-to-end tests (Playwright), load testing, error monitoring (Sentry), accessibility audit.
8. Multi-language (Bangla) support and a mobile app.
