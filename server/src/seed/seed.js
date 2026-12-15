/**
 * Seeds the database with demo users, products, orders and reviews.
 * Run with: npm run seed   (WARNING: clears existing ShopNest data)
 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { slugify } from '../lib/productQuery.js';
import { computeTotals } from '../lib/pricing.js';

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

const products = [
  ['Classic Leather Watch', 'Accessories', 'Tempo', 8999, 11999, ['photo-1524592094714-0f0654e20314', 'photo-1523275335684-37898b6baf30'], 14, true],
  ['Minimal Analog Watch', 'Accessories', 'Tempo', 6499, null, ['photo-1522312346375-d1a52e2b99b3'], 22, false],
  ['Wireless Over-Ear Headphones', 'Electronics', 'Sonic', 14999, 18999, ['photo-1505740420928-5e560c06d30e', 'photo-1484704849700-f032a568e944'], 9, true],
  ['True Wireless Earbuds', 'Electronics', 'Sonic', 7999, 9999, ['photo-1590658268037-6bf12165a8df'], 30, true],
  ['Smart Fitness Band', 'Electronics', 'Pulse', 5499, null, ['photo-1575311373937-040b8e1fd5b6'], 4, false],
  ['Portable Bluetooth Speaker', 'Electronics', 'Sonic', 6999, 8499, ['photo-1608043152269-423dbba4e7e1'], 18, false],
  ['Everyday Canvas Backpack', 'Bags', 'Trail', 4999, 6499, ['photo-1553062407-98eeb64c6a62', 'photo-1622560480605-d83c853bc5c3'], 25, true],
  ['Leather Crossbody Bag', 'Bags', 'Maison', 7499, null, ['photo-1548036328-c9fa89d128fa'], 3, false],
  ['Classic White Sneakers', 'Footwear', 'Stride', 9999, 12499, ['photo-1549298916-b41d501d3772', 'photo-1600185365483-26d7a4cc7519'], 16, true],
  ['Running Shoes', 'Footwear', 'Stride', 11999, null, ['photo-1542291026-7eec264c27ff'], 12, false],
  ['Aviator Sunglasses', 'Accessories', 'Lumen', 3499, 4499, ['photo-1572635196237-14b3f281503f'], 40, false],
  ['Ceramic Pour-Over Coffee Set', 'Home', 'Brew & Co', 4299, null, ['photo-1495474472287-4d71bcdd2085'], 20, false],
  ['Scented Soy Candle Trio', 'Home', 'Glow', 2499, 2999, ['photo-1602874801006-e26c4d8f7a4c'], 35, true],
  ['Linen Throw Pillow', 'Home', 'Nest', 1999, null, ['photo-1584100936595-c0654b55a2e2'], 0, false],
  ['Hydrating Skincare Set', 'Beauty', 'Dewy', 5999, 7499, ['photo-1556228578-8c89e6adf883'], 15, true],
  ['Botanical Face Serum', 'Beauty', 'Dewy', 3299, null, ['photo-1620916566398-39f1143ab7be'], 26, false],
];

const descriptions = {
  Accessories: 'Thoughtfully designed with premium materials and a timeless silhouette. Made to be worn every day and to last for years.',
  Electronics: 'Clear, powerful performance with a long-lasting battery and an intuitive design. Includes a 1-year warranty.',
  Bags: 'Durable, practical and stylish, with smart compartments to keep your everyday essentials organised.',
  Footwear: 'Lightweight comfort with a cushioned sole and breathable upper, designed for all-day wear.',
  Home: 'Bring warmth and character to your space with this beautifully crafted piece for the modern home.',
  Beauty: 'Gentle, dermatologist-tested formula with natural ingredients for healthy, glowing skin.',
};

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({}), Review.deleteMany({})]);

  const [admin, customer] = await User.create([
    { name: 'Admin User', email: 'admin@shopnest.dev', password: 'Admin@12345', role: 'admin' },
    { name: 'Ayesha Khan', email: 'customer@shopnest.dev', password: 'Customer@123', role: 'customer', phone: '0300 1234567' },
  ]);

  const created = await Product.insertMany(
    products.map(([name, category, brand, price, comparePrice, images, stock, featured]) => ({
      name,
      slug: slugify(name),
      category,
      brand,
      price,
      comparePrice: comparePrice || undefined,
      images: images.map(img),
      stock,
      featured,
      description: descriptions[category],
      tags: [category.toLowerCase(), brand.toLowerCase()],
    })),
  );

  // A delivered order (so the demo customer can leave a review) and a pending one.
  const address = { fullName: 'Ayesha Khan', phone: '0300 1234567', address: 'House 12, Street 4, Gulberg III', city: 'Lahore', postalCode: '54000' };
  const mkOrder = (prods, status, daysAgo) => {
    const items = prods.map((p) => ({ product: p._id, name: p.name, slug: p.slug, image: p.images[0], price: p.price, qty: 1 }));
    const date = new Date(Date.now() - daysAgo * 86400000);
    return {
      orderNumber: `SN-SEED${daysAgo}${status.slice(0, 2).toUpperCase()}`,
      user: customer._id,
      items,
      shippingAddress: address,
      status,
      isPaid: status === 'delivered',
      ...computeTotals(items),
      statusHistory: [{ status: 'pending', at: date, by: 'customer' }, ...(status !== 'pending' ? [{ status, at: date, by: 'admin' }] : [])],
      createdAt: date,
      updatedAt: date,
    };
  };
  await Order.insertMany([mkOrder([created[0], created[3]], 'delivered', 9), mkOrder([created[6]], 'shipped', 3), mkOrder([created[12], created[14]], 'pending', 0)]);
  for (const p of [created[0], created[3], created[6], created[12], created[14]]) await Product.updateOne({ _id: p._id }, { $inc: { sold: 1 } });

  await Review.create({ product: created[0]._id, user: customer._id, name: customer.name, rating: 5, comment: 'Beautiful watch, feels premium and arrived quickly.' });
  await Review.recalculate(created[0]._id);

  console.log(`✔ Seeded ${created.length} products, 3 orders, 2 users`);
  console.log('  Admin:    admin@shopnest.dev / Admin@12345');
  console.log('  Customer: customer@shopnest.dev / Customer@123');
  console.log(`  (admin id ${admin._id})`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('✖ Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
