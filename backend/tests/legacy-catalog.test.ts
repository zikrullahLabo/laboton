import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assetUrl, plainText, priceOptions } from '../src/modules/products/legacy-catalog.mapper.js';

test('legacy prices preserve units and decode literal escaped spaces', () => {
  assert.deepEqual(priceOptions('{"11690":"Each of 1"}'), [{ amount: 11690, unit: 'Each of 1' }]);
  assert.equal(priceOptions(JSON.stringify({ '12530\\u00a0': 'Each of 1' }))[0].amount, 12530);
  assert.deepEqual(priceOptions(JSON.stringify({ ' 1,250.50\u00a0': 'Pack of 2' })), [{ amount: 1250.5, unit: 'Pack of 2' }]);
  for (const value of [null, '', 'NULL', '{}', '{"request":"Each"}', '{"-1":"Each"}', '[]']) assert.deepEqual(priceOptions(value), []);
});
test('legacy markup becomes text while measurement comparisons are preserved', () => {
  assert.equal(plainText('<p>Power &amp; precision</p><script>alert(1)</script>'), 'Power & precision');
  assert.equal(plainText('Noise &lt; 15 µV<sub>p-p</sub>'), 'Noise < 15 µVp-p');
  assert.equal(plainText('<ul><li>First</li><li>Second</li></ul>'), 'First Second');
});
test('legacy image paths resolve within the configured Apache site', () => {
  const base = 'http://localhost/abimed.com/';
  assert.equal(assetUrl('/assets/products/image.webp', base), base + 'assets/products/image.webp');
  assert.equal(assetUrl('assets/products/image.webp', base), base + 'assets/products/image.webp');
  assert.equal(assetUrl('javascript:alert(1)', base), undefined);
  assert.equal(assetUrl('../private/file', base), undefined);
  assert.equal(assetUrl('//other.example/file', base), undefined);
});
