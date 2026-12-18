# TechStore security measures (for the project report)

## Authentication and sessions
- Passwords are hashed with **bcrypt** (bcryptjs); plain passwords are never stored or logged.
- Login uses a **JWT in an httpOnly cookie**: JavaScript cannot read it (XSS cannot steal it). `secure` in production (HTTPS only), `sameSite=lax` (basic CSRF protection).
- Blocked or deleted users are rejected on every request (`requireAuth` re-checks the database), so blocking takes effect immediately.
- Roles are reloaded from the database, not trusted from the token.
- The chat socket accepts the cookie or a 60-second single-purpose "socket ticket"; a ticket can never be used as a login token.

## Authorization (who may do what)
- Every protected route uses `requireAuth` and `requireRole(...)`: customer, seller (approved only) and admin areas are separate.
- Data is scoped to its owner in the service layer: customers see only their orders, sellers only their products and orders, chats only to their participants (others get 404).
- Admins cannot block themselves or other admins; sellers cannot review or chat about their own products.
- Pages are also guarded in the browser (`proxy.ts`, `RequireRole`), but the API is the real gate.

## Input validation
- **Zod** validates every request body and every query string; errors return clear per-field messages.
- Prisma uses parameterized queries, so SQL injection is not possible (tested with injection text).
- React escapes output (XSS); JSON bodies are limited to 1 MB (413 beyond that).
- Uploads: type allow-list, 5 MB limit, 8 files, and a **file-signature check** (a text file renamed `.png` is rejected).

## Network and headers
- **Helmet** on the API: CSP, HSTS, no-sniff, frame protection, no `X-Powered-By`.
- Next.js adds `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS.
- **CORS** allows only `CLIENT_URL` (with credentials); Socket.io uses the same origin rule.
- HTTPS is provided by Vercel and Render in production.

## Rate limiting
| Limiter | Rule |
|---|---|
| Whole API | 600 requests / minute / IP |
| Login | 5 failed attempts / 15 min per email |
| Register | 10 / hour / IP |
| Password change | 5 failed / 15 min per user |
| Payment | 10 failed / 10 min per user |
| Chat messages | 20 / 10 s per user |
| Image upload | 30 / 10 min per user |

## Payments and sensitive data
- Payments are simulated. **Card numbers, CVV and OTPs are never stored**; the Payment table keeps only method, transaction ID, amount and status.
- The order and stock change happen in one database transaction, only after payment succeeds.
- Secrets (`DATABASE_URL`, `JWT_SECRET`, Cloudinary keys) live only in `server/.env`, which is git-ignored; the server refuses to start without a valid `JWT_SECRET`.
- Error responses never reveal stack traces; unexpected errors are logged on the server only.

## Reliability and speed
- Friendly error and 404 pages, loading skeletons, toast messages, and a global error boundary.
- Database indexes on all foreign keys and filters, plus trigram (pg_trgm) indexes for text search.
- Pagination on lists, short in-memory caching of home, category, product and filter data (cleared on changes), Cloudinary image resizing.
- Neon provides automatic database backups and point-in-time restore.
