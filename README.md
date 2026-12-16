# ShopNest

An online store. Customers search and filter products, add them to a cart, check out with cash on delivery, track orders and leave reviews. Admins manage products and orders and see sales on a dashboard.

Prices are always worked out on the server, and stock is reserved when an order is placed, so the store can't sell more than it has.

Built with MongoDB, Express, React and Node.js, plus Tailwind CSS, Recharts and Zod.

## Run it

```bash
npm run install:all
cp server/.env.example server/.env   # add your MONGO_URI and JWT_SECRET
npm run seed
npm run dev                          # http://localhost:5173
```

## Demo logins

- Admin: admin@shopnest.dev / Admin@12345
- Customer: customer@shopnest.dev / Customer@123

All products and orders are demo data.
