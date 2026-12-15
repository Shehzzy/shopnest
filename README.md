# ShopNest: MERN E-commerce Store

A complete full-stack online store: product catalogue with search, filters and sorting, cart, cash-on-delivery checkout, order tracking, verified-purchase reviews and an admin dashboard with sales analytics.

**Stack:** MongoDB · Express 5 · React 19 · Node.js · Mongoose · React Router 7 · Tailwind CSS v4 · Recharts · Zod · JWT (httpOnly cookies)

## Features

**Customers**
- Browse, search and filter by category, brand, price, stock and featured, sorted by newest, price, rating or popularity. Filters live in the URL, so filtered views can be shared.
- Product pages with image gallery, live stock status, related products and reviews
- Cart saved in the browser, with a free-delivery threshold and stock-aware quantity limits
- Checkout with address validation; orders are paid cash on delivery
- Order history, a progress tracker, and cancellation while an order is still pending
- Reviews limited to customers who received the product (verified purchase), one per product
- Account page to update profile and password

**Admin** (`/admin`)
- Dashboard: revenue, orders, customers, 14-day revenue chart, low-stock alerts, best sellers, recent orders
- Products: create, edit, archive/delete, search, low-stock filter
- Orders: search, filter by status, and status updates that follow the allowed workflow (pending → processing → shipped → delivered, or cancelled)

## Engineering highlights

- **Server-side pricing:** the client only sends product IDs and quantities. Prices and totals are recalculated from the database.
- **Overselling prevention:** stock is reserved with conditional atomic updates (`stock >= qty`). If any item fails, already-reserved items are rolled back. Cancelling an order restocks it.
- **Security:** bcrypt password hashing, JWT in httpOnly SameSite cookies, rate-limited auth endpoints, Helmet headers, Zod validation on every write, escaped regex search and role-based authorisation.
- **Consistent errors:** one error handler maps validation, duplicate-key and not-found errors to clear JSON with field-level messages that the forms display.
- **Unit tests** for pricing, the order workflow and query building (`npm test`, using Node's built-in test runner).

## Getting started

Requirements: **Node.js 20.19+** and **MongoDB** (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all                      # installs root, server and client
cp server/.env.example server/.env       # then edit MONGO_URI / JWT_SECRET
npm run seed                             # demo products, orders and users
npm run dev                              # API on :5000, web app on :5173
```

Open http://localhost:5173. Demo accounts (after seeding):

| Role     | Email                   | Password     |
| -------- | ----------------------- | ------------ |
| Admin    | admin@shopnest.dev      | Admin@12345  |
| Customer | customer@shopnest.dev   | Customer@123 |

The login page has one-click buttons that fill these in.

## Production

```bash
npm run build                 # builds client/dist
NODE_ENV=production npm start # Express serves the API and the built app on one port
```

Set a strong `JWT_SECRET` and your Atlas `MONGO_URI`. The app deploys as a single service on Render, Railway or a VPS.

## API overview

| Method | Endpoint | Access |
| ------ | -------- | ------ |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Public |
| GET / PATCH | `/api/auth/me` | Signed in |
| GET | `/api/products?q=&category=&brand=&minPrice=&maxPrice=&inStock=&sort=&page=` | Public |
| GET | `/api/products/meta`, `/api/products/:slug` | Public |
| POST | `/api/products/:id/reviews` | Customer with a delivered order |
| POST | `/api/orders` · GET `/api/orders/mine` · GET `/api/orders/:id` · PATCH `/api/orders/:id/cancel` | Signed in |
| GET | `/api/admin/stats` | Admin |
| GET / POST / PUT / DELETE | `/api/admin/products[/:id]` | Admin |
| GET · PATCH | `/api/admin/orders` · `/api/admin/orders/:id/status` | Admin |

## Possible extensions

- Online payments with Stripe Checkout (add a `card` payment method plus a webhook that marks orders paid)
- Image uploads to Cloudinary or S3 instead of image URLs
- Order confirmation emails
