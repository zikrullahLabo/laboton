import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Explicit opt-in; only a dedicated *_test database is allowed.
const databaseUrl = process.env.TEST_DATABASE_URL;
if (databaseUrl && !new URL(databaseUrl).pathname.endsWith('_test')) throw new Error('TEST_DATABASE_URL must use a dedicated database ending in _test');
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = databaseUrl || 'mysql://test:test@127.0.0.1:3306/labo_api_test';
const { db } = await import('../src/config/database.js');
const { checkout, changeOrderStatus } = await import('../src/modules/orders/orders.service.js');
after(() => db.$disconnect());

test('MySQL: checkout idempotency, ownership, stock rollback and cancellation', { skip: !databaseUrl }, async () => {
  const suffix = randomUUID();
  const user = await db.user.create({ data: { email: `${suffix}@example.test`, name: 'Integration test', passwordHash: 'not-a-login-hash' } });
  const category = await db.category.create({ data: { name: 'Test', slug: `test-${suffix}` } });
  const products = await Promise.all([1, 2].map(i => db.product.create({ data: { name: `Test ${i}`, sku: `test-${i}-${suffix}`, slug: `test-${i}-${suffix}`, description: '', categoryId: category.id, price: '10.25', stock: 2 } })));
  const address = { name: 'Test', line1: '1 Test Road', city: 'Test', state: 'Test', postalCode: '123456', country: 'IN', phone: '+911234567890' };
  try {
    for (const product of products) await db.cartItem.create({ data: { userId: user.id, productId: product.id, quantity: 1 } });
    const order = await checkout(user.id, 'test-checkout-key', address);
    assert.equal(order.total.toString(), '20.5');
    assert.equal((await checkout(user.id, 'test-checkout-key', address)).id, order.id);
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: products[0].id } })).stock, 1);
    await assert.rejects(checkout(user.id, 'test-checkout-key', { ...address, city: 'Changed' }));
    await changeOrderStatus(order.id, 'CANCELLED');
    await assert.rejects(changeOrderStatus(order.id, 'CANCELLED'));
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: products[0].id } })).stock, 2);
    // A later unavailable product must roll back any earlier reservation.
    const sorted = [...products].sort((a, b) => a.id.localeCompare(b.id));
    await db.product.update({ where: { id: sorted[1].id }, data: { stock: 0 } });
    for (const product of sorted) await db.cartItem.create({ data: { userId: user.id, productId: product.id, quantity: 1 } });
    await assert.rejects(checkout(user.id, 'test-rollback-key', address));
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: sorted[0].id } })).stock, 2);
    assert.equal(await db.cartItem.count({ where: { userId: user.id } }), 2);
  } finally {
    await db.cartItem.deleteMany({ where: { userId: user.id } });
    await db.order.deleteMany({ where: { userId: user.id } });
    await db.product.deleteMany({ where: { categoryId: category.id } });
    await db.category.delete({ where: { id: category.id } });
    await db.user.delete({ where: { id: user.id } });
  }
});
