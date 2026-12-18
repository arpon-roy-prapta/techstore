# TechStore: Electronics E-commerce Platform (university project)

## About this project
A full-stack electronics marketplace (phones, laptops, PC components, accessories, gadgets)
built as a university project. Approved sellers list products, customers buy them, and an
admin runs the platform and acts as customer support.

## Stack
- /client: Next.js (App Router) + TypeScript + Tailwind CSS → deploy on Vercel
- /server: Node.js + Express + TypeScript + Socket.io → deploy on Render
- Database: PostgreSQL (Neon) + Prisma ORM. DATABASE_URL is in server/.env
- Auth: JWT in httpOnly cookies + bcrypt password hashing
- Payments: SIMULATED (mock) payment gateway + Cash on Delivery. No real gateway.
- Images: Cloudinary (keys in server/.env)

## Roles
- customer: browse, search, cart, checkout, track orders, chat, review
- seller: must be approved by admin; manages own products, stock and orders; answers chats
- admin: approves sellers; manages users, categories, brands, all orders; customer support

## Domain rules (electronics)
- Products have: title, brand, model, SKU, description, images, warrantyMonths,
  category-specific specs stored as JSON (e.g. laptop: cpu, ram_gb, storage_gb, screen_in, gpu)
- Products can have variants (color, storage) each with its own price, discount price and stock
- Filters: category, brand, price range, rating, plus spec filters that change per category
- PC parts have compatibility fields: socket, ram_type, form_factor, tdp_watts,
  gpu_length_mm, psu_watts, case_max_gpu_mm, supported_form_factors
- Order statuses: Pending → Confirmed → Packed → Shipped → Delivered, or Cancelled
- Never store card numbers. Payment table keeps only method, transaction ID, amount, status.

## Headline feature: Smart PC Builder
Customers pick parts per slot (CPU, Motherboard, RAM, GPU, Storage, PSU, Case). Later slots show
only compatible parts; conflicts show clear warnings. Live total price and estimated wattage.
Users can save builds and add the whole build to the cart.
Compatibility rules:
- CPU socket = motherboard socket
- RAM type = motherboard RAM type
- Motherboard form factor is supported by the case
- GPU length <= case max GPU length
- PSU watts >= (CPU TDP + GPU TDP + 100) x 1.3
All rules live in ONE well-commented file with unit tests.

## Non-functional goals
- Pages load in under 2 seconds: indexes, pagination, caching, optimized images
- Security: bcrypt, HTTPS in production, Zod validation on every input, Helmet,
  rate-limited login, role checks on every protected route, no secrets in code
- Reliability: friendly error messages, loading states, 404/error pages, server error logging
- Usability: clean, modern, mobile-first UI
- Scalability: separate frontend, API and database

## How to work with me
- I am a student and must explain this code in a viva. Keep code simple, readable and commented.
- Build ONE feature at a time. Plan first for big features.
- TypeScript everywhere. Never commit .env files.
- After finishing a feature: tell me exactly how to test it in the browser (which account,
  which page, what to click), then commit with a clear message.
- If you need something from me (a key, an account, a decision), stop and ask.
