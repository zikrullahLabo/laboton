import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, tokenHash } from '../src/utils/password.js';
import { money, pagination, quantity } from '../src/utils/validation.js';

test('password hashes are salted and verify only the correct password', async () => {
  const password = 'A sufficiently long test password';
  const first = await hashPassword(password);
  assert.notEqual(first, await hashPassword(password));
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword('different password', first), false);
  assert.equal(await verifyPassword(password, 'legacy-bad-hash'), false);
  assert.equal(tokenHash('secret').length, 64);
  assert.notEqual(tokenHash('secret'), tokenHash('other'));
});
test('money and quantities reject ambiguous or unsafe values', () => {
  for (const invalid of ['-1', '1e5', '1.001', 'NaN', '10000000000.00']) assert.equal(money.safeParse(invalid).success, false);
  assert.equal(money.parse('1250.50'), '1250.50');
  for (const invalid of [0, -1, 1.5, 10001]) assert.equal(quantity.safeParse(invalid).success, false);
  assert.equal(pagination.safeParse({ limit: '100000' }).success, false);
});
