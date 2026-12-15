import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTotals, shippingFor, canTransition, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '../src/lib/pricing.js';
import { buildProductFilter, sortFor, slugify, SORTS } from '../src/lib/productQuery.js';

test('shipping is charged below the free-shipping threshold', () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD - 1), SHIPPING_FEE);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD), 0);
});

test('computeTotals sums price × qty and adds shipping', () => {
  assert.deepEqual(computeTotals([{ price: 1000, qty: 2 }, { price: 500, qty: 1 }]), { itemsTotal: 2500, shippingFee: 250, total: 2750 });
  assert.deepEqual(computeTotals([{ price: 6000, qty: 1 }]), { itemsTotal: 6000, shippingFee: 0, total: 6000 });
});

test('order status transitions follow the workflow', () => {
  assert.ok(canTransition('pending', 'processing'));
  assert.ok(canTransition('processing', 'shipped'));
  assert.ok(canTransition('shipped', 'delivered'));
  assert.ok(!canTransition('delivered', 'cancelled'));
  assert.ok(!canTransition('shipped', 'cancelled'));
  assert.ok(!canTransition('cancelled', 'pending'));
});

test('buildProductFilter maps query params to a Mongo filter', () => {
  const f = buildProductFilter({ q: 'watch', category: 'Accessories', minPrice: '1000', maxPrice: '9000', inStock: 'true' });
  assert.equal(f.active, true);
  assert.equal(f.category, 'Accessories');
  assert.deepEqual(f.price, { $gte: 1000, $lte: 9000 });
  assert.deepEqual(f.stock, { $gt: 0 });
  assert.equal(f.$or.length, 4);
  assert.ok(f.$or[0].name.test('Classic Leather WATCH'));
});

test('buildProductFilter escapes regex input and ignores bad numbers', () => {
  const f = buildProductFilter({ q: 'a.*(b', minPrice: 'abc' });
  assert.ok(f.$or[0].name.test('xa.*(by'));
  assert.ok(!f.$or[0].name.test('aXXb'));
  assert.equal(f.price, undefined);
  assert.equal(buildProductFilter({}, { includeInactive: true }).active, undefined);
});

test('sortFor falls back to newest', () => {
  assert.deepEqual(sortFor('price-asc'), { price: 1 });
  assert.deepEqual(sortFor('nope'), SORTS.newest);
});

test('slugify produces URL-safe slugs', () => {
  assert.equal(slugify('Classic Leather Watch!'), 'classic-leather-watch');
  assert.equal(slugify('  Café — Crème  '), 'cafe-creme');
});
