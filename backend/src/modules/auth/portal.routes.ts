import { Router, type RequestHandler } from 'express';
import { createRateLimiter } from '../../config/rate-limit.js';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { db } from '../../config/database.js';
import { env } from '../../env.js';
import { ApiError } from '../../utils/errors.js';
import { hashPassword, verifyPassword, tokenHash } from '../../utils/password.js';
import { legacyMatch, totpCounter } from './portal-crypto.js';

export type PortalUser = { id: string; name: string; email: string; role: 'ADMIN' | 'CUSTOMER'; username?: string };
declare global { namespace Express { interface Request { portal?: { user: PortalUser; sessionId: string; ownerId: bigint } } } }
async function staffRole(role: string) {
  if (!/^\d+$/.test(role)) return false;
  const record = await db.legacyRole.findUnique({ where: { id: Number(role) } });
  return record?.status === 1 && ['super admin', 'admin'].includes(record.role?.trim().toLowerCase() || '');
}
export const requirePortal: RequestHandler = async (req, _res, next) => {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(req.get('Authorization') || '');
  if (!match) throw new ApiError(401, 'Please sign in');
  const session = await db.portalSession.findUnique({ where: { tokenHash: tokenHash(match[1]) } });
  if (!session || session.expiresAt <= new Date()) throw new ApiError(401, 'Your session has expired');
  let user: PortalUser;
  if (session.ownerType === 'staff') {
    const account = await db.legacyStaff.findUnique({ where: { id: session.ownerId } });
    if (!account || account.status !== 1 || account.deviceCheck || (account.twoStep && session.totpCounter === null) || !await staffRole(account.role)) throw new ApiError(401, 'Your account is unavailable');
    user = { id: account.id.toString(), name: account.name, email: account.email, username: account.username, role: 'ADMIN' };
  } else {
    const account = await db.legacyCustomer.findUnique({ where: { id: session.ownerId } });
    if (!account || account.status !== 1) throw new ApiError(401, 'Your account is unavailable');
    user = { id: account.id.toString(), name: [account.firstName, account.lastName].filter(Boolean).join(' ') || account.email, email: account.email, role: 'CUSTOMER' };
  }
  req.portal = { user, sessionId: session.id, ownerId: session.ownerId }; next();
};
export const requireAdmin: RequestHandler = (req, _res, next) => { if (req.portal?.user.role !== 'ADMIN') throw new ApiError(403, 'Administrator access required'); next(); };
export const portalRouter = Router();
const limit = createRateLimiter('portal');
portalRouter.post('/login', limit, async (req, res) => {
  const input = z.object({ identifier: z.string().trim().min(1).max(255), password: z.string().min(1).max(128), admin: z.boolean().default(false), remember: z.boolean().default(false), code: z.string().regex(/^\d{6}$/).optional() }).strict().parse(req.body);
  let ownerId: bigint, user: PortalUser, counter: bigint | null = null;
  if (input.admin) {
    const account = await db.legacyStaff.findFirst({ where: { OR: [{ username: input.identifier }, { email: input.identifier }] } });
    // The existing site's private salt is supplied only through backend configuration.
    if (!env.LEGACY_SITE_SALT) throw new ApiError(503, 'Legacy administrator login is not configured');
    if (!account || !legacyMatch(input.password, account.password, account.salt, env.LEGACY_SITE_SALT) || account.status !== 1 || !await staffRole(account.role)) throw new ApiError(401, 'Invalid username or password');
    if (account.deviceCheck) throw new ApiError(403, 'This account requires device verification. Please use the existing administration portal.');
    if (account.twoStep) {
      if (!account.totpSecret) throw new ApiError(403, 'Set up your authenticator in the existing administration portal first.');
      counter = totpCounter(account.totpSecret, input.code || '');
      if (counter === null) throw new ApiError(401, 'Enter a valid six-digit authenticator code');
    }
    ownerId = account.id;
    user = { id: account.id.toString(), name: account.name, email: account.email, username: account.username, role: 'ADMIN' };
  } else {
    const accounts = await db.legacyCustomer.findMany({ where: { email: input.identifier }, take: 2 });
    const account = accounts.length === 1 ? accounts[0] : null;
    const valid = account?.password?.startsWith('scrypt:') ? await verifyPassword(input.password, account.password) : legacyMatch(input.password, account?.password || '');
    if (!account || !valid || account.status !== 1) throw new ApiError(401, 'Invalid email or password');
    ownerId = account.id;
    user = { id: account.id.toString(), name: [account.firstName, account.lastName].filter(Boolean).join(' ') || account.email, email: account.email, role: 'CUSTOMER' };
  }
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + (input.remember ? env.SESSION_DAYS * 86400000 : 8 * 3600000));
  try { await db.portalSession.create({ data: { tokenHash: tokenHash(token), ownerType: input.admin ? 'staff' : 'customer', ownerId, expiresAt, totpCounter: counter } }); }
  catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ApiError(401, 'Authenticator code already used; wait for the next code'); throw error; }
  res.json({ data: { user, token, expiresAt } });
});
portalRouter.post('/register', limit, async (req, res) => {
  const input = z.object({ name: z.string().trim().min(1).max(100), email: z.email().max(255).transform(v => v.toLowerCase()), phone: z.string().regex(/^\+?[\d ()-]{7,25}$/), password: z.string().min(12).max(128) }).strict().parse(req.body);
  const password = await hashPassword(input.password);
  await db.$transaction(async tx => {
    if (await tx.legacyCustomer.findFirst({ where: { email: input.email } })) throw new ApiError(409, 'An account with this email already exists');
    await tx.legacyCustomer.create({ data: { firstName: input.name, email: input.email, phone: input.phone, password, assignedTo: '', status: 1 } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  res.status(201).json({ data: { message: 'Account created. Please sign in.' } });
});
portalRouter.get('/me', requirePortal, (req, res) => { res.json({ data: req.portal!.user }); });
portalRouter.post('/logout', requirePortal, async (req, res) => { await db.portalSession.updateMany({ where: { id: req.portal!.sessionId }, data: { expiresAt: new Date() } }); res.status(204).end(); });
portalRouter.patch('/profile', requirePortal, async (req, res) => {
  const { name } = z.object({ name: z.string().trim().min(1).max(100) }).strict().parse(req.body);
  if (req.portal!.user.role !== 'CUSTOMER') throw new ApiError(403, 'Staff profiles are managed in the existing administration portal');
  await db.legacyCustomer.update({ where: { id: req.portal!.ownerId }, data: { firstName: name, lastName: null } });
  res.json({ data: { ...req.portal!.user, name } });
});
portalRouter.get('/admin/users', requirePortal, requireAdmin, async (_req, res) => {
  const [staff, roles] = await Promise.all([db.legacyStaff.findMany({ select: { id: true, name: true, email: true, username: true, role: true, status: true }, orderBy: { id: 'asc' } }), db.legacyRole.findMany()]);
  res.json({ data: staff.map(account => ({ ...account, id: account.id.toString(), role: roles.find(role => String(role.id) === account.role)?.role || 'Unassigned' })) });
});
portalRouter.get('/admin/customers', requirePortal, requireAdmin, async (_req, res) => {
  const rows = await db.legacyCustomer.findMany({ take: 500, select: { id: true, firstName: true, lastName: true, email: true, status: true }, orderBy: { id: 'desc' } });
  res.json({ data: rows.map(row => ({ id: row.id.toString(), name: [row.firstName, row.lastName].filter(Boolean).join(' '), email: row.email, status: row.status })) });
});
