import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
export function legacyMatch(password: string, hash: string, salt = '', siteSalt = '') {
  if (!/^[a-f0-9]{32}$/i.test(hash)) return false;
  return timingSafeEqual(Buffer.from(createHash('md5').update(password + siteSalt + salt).digest('hex'), 'hex'), Buffer.from(hash, 'hex'));
}
export function totpCounter(secret: string, code: string, now = Date.now()): bigint | null {
  if (!/^\d{6}$/.test(code)) return null;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const letter of secret.toUpperCase().replace(/=+$/, '')) {
    const value = alphabet.indexOf(letter); if (value < 0) return null;
    bits += value.toString(2).padStart(5, '0');
  }
  const key = Buffer.from((bits.match(/.{8}/g) || []).map(byte => parseInt(byte, 2)));
  if (!key.length) return null;
  for (const offset of [0, -1, 1]) {
    const counter = BigInt(Math.floor(now / 30000) + offset);
    const buffer = Buffer.alloc(8); buffer.writeBigUInt64BE(counter);
    const digest = createHmac('sha1', key).update(buffer).digest();
    const start = digest[digest.length - 1] & 15;
    const expected = ((digest.readUInt32BE(start) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return counter;
  }
  return null;
}
