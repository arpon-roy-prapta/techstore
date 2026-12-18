# Deploying TechStore: Neon (database) + Render (API) + Vercel (website)

```
Browser ──► Vercel (Next.js website)
               │  /api/*  is forwarded by next.config.ts (server to server)
               ▼
            Render (Express API + Socket.io) ──► Neon (PostgreSQL)
Browser ──► Render directly, only for the live-chat WebSocket
```

Because the browser only ever talks to the Vercel address for normal requests, the login cookie is a
**first-party cookie** on the Vercel domain (`httpOnly`, `secure`, `sameSite=lax`). No cross-site cookie
tricks are needed. The chat WebSocket goes straight to Render, so it uses a short-lived "socket ticket"
instead of the cookie, and Render only accepts connections from your Vercel address (CORS).

Do the three parts in this order: **1 Neon → 2 Render → 3 Vercel → 4 link them → 5 seed**.

---

## Environment variables

### Render (API)
| Name | Value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | turns on secure cookies |
| `DATABASE_URL` | Neon **pooled** connection string | host contains `-pooler` |
| `DIRECT_URL` | Neon **direct** connection string | used for migrations during the build |
| `JWT_SECRET` | 48+ random characters | make a NEW one for production (command below) |
| `JWT_EXPIRES_DAYS` | `7` | |
| `CLIENT_URL` | `https://your-app.vercel.app` | exact Vercel address, no trailing slash |
| `TRUST_PROXY` | `2` | Vercel + Render's load balancer, so rate limits see the real visitor |
| `CLOUDINARY_CLOUD_NAME` | from Cloudinary | |
| `CLOUDINARY_API_KEY` | from Cloudinary | |
| `CLOUDINARY_API_SECRET` | from Cloudinary | |

Do **not** set `PORT`; Render sets it.
Make a secret in PowerShell: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Vercel (website)
| Name | Value | Notes |
|---|---|---|
| `API_URL` | `https://your-api.onrender.com` | used by the `/api` forwarding; no trailing slash |
| `NEXT_PUBLIC_SOCKET_URL` | `https://your-api.onrender.com` | where the browser opens the chat connection |

Both are read when the site is **built**, so after changing one, redeploy on Vercel.

---

## 1. Neon (database)
1. Sign in at neon.tech and create a project (pick a region close to your Render region).
2. On the project dashboard click **Connect**. Copy two strings:
   - turn **Connection pooling ON** and copy the string: this is `DATABASE_URL`;
   - turn it **OFF** and copy the string: this is `DIRECT_URL`.
3. (Optional, for tests) **Branches → Create branch** from main, copy its connection string. Use it as
   `TEST_DATABASE_URL` when running `npm test -w server`, so tests never touch your real data.

## 2. Render (API)
1. Push the project to GitHub (the `.env` files are git-ignored, so no secrets go up).
2. On render.com: **New → Web Service**, connect the repository.
3. Fill in:
   - **Root Directory:** leave empty (the repository root)
   - **Runtime:** Node
   - **Build Command:** `npm install --include=dev && npm run build:render -w server`
   - **Start Command:** `npm run start -w server`
   - **Health Check Path:** `/api/health`
   - **Instance type:** Free is fine for the demo (see the note about sleeping below)
4. Under **Environment**, add every variable from the Render table above. For `CLIENT_URL` write a placeholder
   (`https://placeholder.vercel.app`) for now; you will fix it in step 4.
5. Click **Create Web Service**. The build generates the Prisma client, **applies the database migrations**
   (`prisma migrate deploy`) and compiles the server. When the log says "API running", open
   `https://your-api.onrender.com/api/health`: it should show `"database":"connected"`.

(`render.yaml` in the repository describes the same service if you prefer **New → Blueprint**.)

## 3. Vercel (website)
1. On vercel.com: **Add New → Project**, import the same repository.
2. Set **Root Directory** to `client`. Framework preset: Next.js (detected automatically).
3. Add the two Vercel environment variables (using your real Render address) and click **Deploy**.
4. Copy the final address (for example `https://techstore.vercel.app`).

## 4. Link them
1. Back on Render → your service → **Environment**: set `CLIENT_URL` to the exact Vercel address
   (no trailing slash). Render restarts by itself.
2. Open the Vercel site. Check: the home page shows "All systems online", registering and logging in work,
   and (as the seller) uploading a product image works.

## 5. Put demo data in the production database
The seed script is **destructive**: it empties every table and fills in demo data. Run it only on a fresh
database, once, from your own computer, pointing at the production Neon database.

```powershell
cd C:\E-commerce_Project\server
$env:DATABASE_URL = "paste the pooled Neon string"
$env:DIRECT_URL   = "paste the direct Neon string"
npm run db:seed
Remove-Item Env:DATABASE_URL, Env:DIRECT_URL
```

(Values set in PowerShell win over `server/.env`, so your local database is not touched. Do not set
`NODE_ENV=production` for this command: the seed refuses to run in production mode on purpose.)
It takes about a minute. Then log in at your Vercel address with `admin@test.com` / `Test@1234`.

**Before you share the link:** the demo accounts all use the public password `Test@1234`. For a university
demo this is fine; for anything longer, change the admin password on the profile page and block or delete
the other demo accounts from the admin Users page.

## Good to know
- **Free Render instances sleep** after ~15 minutes without traffic; the first request afterwards takes about
  30-60 seconds. Open the site once before your demo, or ping `/api/health` every 10 minutes with a free
  uptime monitor.
- **New database changes:** create the migration locally (`npm run db:migrate`), commit it, push. The next
  Render deploy applies it automatically in the build step.
- **Rollback:** Render and Vercel both keep old deployments; use **Rollback / Promote** on the dashboard.
- **Backups:** Neon keeps a history you can restore from (Branches → Restore); check the retention of your plan.
- **Custom domain:** add it in Vercel, then update `CLIENT_URL` on Render to the new address.
