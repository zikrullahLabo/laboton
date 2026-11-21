import { Router } from 'express';
import { createRateLimiter } from '../../config/rate-limit.js';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '../../config/database.js';
import { env } from '../../env.js';
import { authenticate, publicUser } from '../../middleware/auth.js';
import { hashPassword, tokenHash, verifyPassword } from '../../utils/password.js';
import { ApiError } from '../../utils/errors.js';

export const authRouter = Router();
authRouter.use(createRateLimiter('auth'));
const credentials = z.object({ email: z.email().max(191).transform(s => s.toLowerCase()), password: z.string().min(12).max(128) }).strict();
authRouter.post('/register', async (req, res) => {
  const { name, email, password } = credentials.extend({ name: z.string().trim().min(1).max(100) }).parse(req.body);
  const user = await db.user.create({ data: { name, email, passwordHash: await hashPassword(password) }, select: publicUser });
  res.status(201).json({ data: user });
});
authRouter.post('/login', async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await db.user.findUnique({ where: { email } });
  // Perform the same KDF for missing accounts to reduce account timing disclosure.
  const encoded = user?.passwordHash || `scrypt:${'0'.repeat(32)}:${'0'.repeat(128)}`;
  const valid = await verifyPassword(password, encoded);
  if (!user || !valid || !user.active) throw new ApiError(401, 'Invalid email or password');
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + env.SESSION_DAYS * 86400000);
  await db.$transaction([
    db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } }),
    db.session.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt } }),
  ]);
  res.set('Cache-Control', 'no-store').json({ data: { token, tokenType: 'Bearer', expiresAt, user: { id: user.id, name: user.name, email: user.email, role: user.role } } });
});
authRouter.post('/logout', authenticate, async (req, res) => {
  await db.session.deleteMany({ where: { id: req.auth!.sessionId } });
  res.status(204).end();
});
authRouter.get('/me', authenticate, async (req, res) => {
  res.json({ data: await db.user.findUniqueOrThrow({ where: { id: req.auth!.userId }, select: publicUser }) });
});
