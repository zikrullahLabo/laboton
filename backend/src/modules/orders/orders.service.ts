import { Prisma, OrderStatus } from '../../generated/prisma/client.js';
import { db } from '../../config/database.js';
import { ApiError } from '../../utils/errors.js';

export type Address = { name: string; line1: string; line2?: string; city: string; state: string; postalCode: string; country: string; phone: string };
export async function checkout(userId: string, key: string, shippingAddress: Address) {
  return db.$transaction(async tx => {
    const idempotencyKey = `${userId}:${key}`;
    const existing = await tx.order.findUnique({ where: { idempotencyKey }, include: { items: true } });
    if (existing) {
      if (JSON.stringify(existing.shippingAddress) !== JSON.stringify(JSON.parse(JSON.stringify(shippingAddress)))) {
        // MySQL JSON key order is normalized; compare fields rather than serialization.
        const saved = existing.shippingAddress as Record<string, unknown>;
        if (Object.entries(shippingAddress).some(([k, v]) => saved[k] !== v) || Object.keys(saved).length !== Object.keys(shippingAddress).length) throw new ApiError(409, 'Idempotency key was used with a different address');
      }
      return existing;
    }
    const cart = await tx.cartItem.findMany({ where: { userId }, include: { product: true }, orderBy: { productId: 'asc' } });
    if (!cart.length) throw new ApiError(400, 'Your cart is empty');
    const currency = cart[0].product.currency;
    let total = new Prisma.Decimal(0);
    for (const item of cart) {
      if (item.product.currency !== currency) throw new ApiError(409, 'Cart currencies must match');
      const reserved = await tx.product.updateMany({ where: { id: item.productId, active: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
      if (reserved.count !== 1) throw new ApiError(409, `${item.product.name} is unavailable in the requested quantity`);
      total = total.plus(item.product.price.mul(item.quantity));
    }
    if (total.greaterThan('9999999999.99')) throw new ApiError(400, 'Order total exceeds the allowed limit');
    const order = await tx.order.create({ data: {
      userId, idempotencyKey, shippingAddress, total, currency,
      items: { create: cart.map(item => ({ productId: item.productId, name: item.product.name, unitPrice: item.product.price, quantity: item.quantity })) },
    }, include: { items: true } });
    await tx.cartItem.deleteMany({ where: { userId } });
    return order;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'], PROCESSING: ['SHIPPED', 'CANCELLED'], SHIPPED: ['COMPLETED'], COMPLETED: [], CANCELLED: [],
};
export function canTransition(from: OrderStatus, to: OrderStatus) { return transitions[from].includes(to); }
export async function changeOrderStatus(orderId: string, status: OrderStatus) {
  return db.$transaction(async tx => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, payments: true } });
    if (!canTransition(order.status, status)) throw new ApiError(409, 'Order status transition is not allowed');
    if (status === 'CANCELLED' && order.payments.some(p => p.status === 'SUCCEEDED')) throw new ApiError(409, 'Refund the settled payment before cancelling this order');
    if (status === 'PROCESSING' && !order.payments.some(p => p.status === 'SUCCEEDED')) throw new ApiError(409, 'Order must be paid before processing');
    const changed = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status } });
    if (changed.count !== 1) throw new ApiError(409, 'Order was updated; retry');
    if (status === 'CANCELLED') {
      for (const item of order.items) await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'FAILED' } });
    }
    return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
