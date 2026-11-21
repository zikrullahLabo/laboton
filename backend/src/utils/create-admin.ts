import { z } from 'zod';
import { db } from '../config/database.js';
import { hashPassword } from './password.js';

async function main() {
  const data = z.object({ ADMIN_EMAIL: z.email().max(191).transform(s => s.toLowerCase()), ADMIN_NAME: z.string().min(1).max(100), ADMIN_PASSWORD: z.string().min(16).max(128) }).parse(process.env);
  // Fails on duplicate email rather than silently elevating an existing account.
  await db.user.create({ data: { email: data.ADMIN_EMAIL, name: data.ADMIN_NAME, passwordHash: await hashPassword(data.ADMIN_PASSWORD), role: 'ADMIN' } });
  console.log('Administrator created. Remove ADMIN_PASSWORD from your environment.');
}
void main().catch(() => { console.error('Administrator creation failed. Check configuration and ensure the email is unused.'); process.exitCode = 1; }).finally(() => db.$disconnect());
