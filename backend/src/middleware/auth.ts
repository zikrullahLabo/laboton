import type { RequestHandler } from 'express';
import type { Role } from '../generated/prisma/client.js';
import { db } from '../config/database.js';
import { tokenHash } from '../utils/password.js';
import { ApiError } from '../utils/errors.js';

declare global {
  namespace Express {
    interface Request { auth?: { userId: string; role: Role; sessionId: string } }
  }
}
export const authenticate: RequestHandler = async (req, _res, next) => {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
  if (!match) throw new ApiError(401, 'Authentication required');
  const session = await db.session.findUnique({ where: { tokenHash: tokenHash(match[1]) }, include: { user: true } });
  if (!session || session.expiresAt <= new Date() || !session.user.active) throw new ApiError(401, 'Session expired or invalid');
  req.auth = { userId: session.userId, role: session.user.role, sessionId: session.id };
  next();
};
export const adminOnly: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'ADMIN') throw new ApiError(403, 'Administrator access required');
  next();
};
export const publicUser = { id: true, name: true, email: true, role: true, active: true, createdAt: true } as const;
