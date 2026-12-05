import type { Order as PublicOrder } from '../../../packages/contracts/types.js';
export type { MenuItem, OrderStatus, Slot, OrderEvent } from '../../../packages/contracts/types.js';
export type Order = PublicOrder & { checkoutKey?: string; fingerprint?: string; replayed?: boolean; ownerId?: string };
