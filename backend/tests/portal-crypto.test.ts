import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { legacyMatch,totpCounter } from '../src/modules/auth/portal-crypto.js';
test('staff passwords require both the site salt and account salt',()=>{
  const hash=createHash('md5').update('password-site-account').digest('hex');
  assert.equal(legacyMatch('password',hash,'-account','-site'),true);
  assert.equal(legacyMatch('password',hash,'-account','wrong'),false);
  assert.equal(legacyMatch('wrong',hash,'-account','-site'),false);
  assert.equal(legacyMatch('password','not-a-hash'),false);
});
test('TOTP matches the RFC test vector and rejects wrong or expired codes',()=>{
  const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(totpCounter(secret,'287082',59000),1n);
  assert.equal(totpCounter(secret,'287082',590000),null);
  assert.equal(totpCounter(secret,'123',59000),null);
  assert.equal(totpCounter(secret,'000000',59000),null);
});
