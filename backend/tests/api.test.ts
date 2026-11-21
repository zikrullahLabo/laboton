import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/labo_api_test';
const { app } = await import('../src/app.js');
const { db } = await import('../src/config/database.js');
const { parseEnv } = await import('../src/env.js');
const { canTransition } = await import('../src/modules/orders/orders.service.js');
after(() => db.$disconnect());

test('liveness, security headers, and structured 404 work without a database', async () => {
  const response = await request(app).get('/health/live').expect(200);
  assert.equal(response.body.status, 'ok');
  assert.equal(response.headers['x-powered-by'], undefined);
  assert.ok(response.headers['x-content-type-options']);
  await request(app).get('/unknown').expect(404);
});
test('private endpoints reject missing and malformed bearer credentials before database access', async () => {
  for (const path of ['users', 'cart', 'orders', 'quotations', 'payments', 'auth/me']) {
    await request(app).get(`/api/v1/${path}`).expect(401);
  }
  await request(app).get('/api/v1/cart').set('Authorization', 'Bearer bad').expect(401);
});
test('registration prevents role injection and invalid credentials', async () => {
  const response = await request(app).post('/api/v1/auth/register').send({ name: 'Test', email: 'test@example.com', password: 'long-test-password', role: 'ADMIN' }).expect(400);
  assert.equal(response.body.error, 'Validation failed');
  await request(app).post('/api/v1/auth/login').send({ email: 'invalid', password: 'short' }).expect(400);
});
test('invalid JSON, excessive pagination, and untrusted origins are rejected', async () => {
  await request(app).post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{').expect(400);
  await request(app).get('/api/v1/products?limit=999999').expect(400);
  await request(app).get('/health/live').set('Origin', 'https://untrusted.example').expect(403);
  const response = await request(app).options('/api/v1/orders').set('Origin', 'http://localhost:3000').set('Access-Control-Request-Method', 'POST').expect(204);
  assert.ok(response.headers['access-control-allow-headers'].includes('Idempotency-Key'));
});
test('production configuration rejects insecure origins and placeholders', () => {
  assert.throws(() => parseEnv({ NODE_ENV: 'production', DATABASE_URL: 'mysql://u:p@db/shop', CORS_ORIGINS: 'http://shop.example.com' }));
  assert.throws(() => parseEnv({ NODE_ENV: 'production', DATABASE_URL: 'mysql://DB_USER:DB_PASSWORD@DB_HOST/shop', CORS_ORIGINS: 'https://shop.example.com' }));
});
test('order transitions prevent repeated cancellation and reopening completed orders', () => {
  assert.equal(canTransition('PENDING', 'CANCELLED'), true);
  assert.equal(canTransition('CANCELLED', 'CANCELLED'), false);
  assert.equal(canTransition('COMPLETED', 'PROCESSING'), false);
  assert.equal(canTransition('PENDING', 'COMPLETED'), false);
});
