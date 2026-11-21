import { z } from 'zod';

export const id = z.string().cuid();
export const quantity = z.number().int().min(1).max(10000);
export const pagination = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
export const slug = z.string().min(1).max(191).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const money = z.string().regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/, 'Use a nonnegative decimal string with at most two decimal places');
export function pageArgs(query: unknown) {
  const { page, limit } = pagination.parse(query);
  return { page, limit, skip: (page - 1) * limit, take: limit };
}
