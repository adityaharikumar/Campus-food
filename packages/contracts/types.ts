export type Role = 'student' | 'kitchen' | 'admin';
export type MenuItem = { id: string; name: string; description: string; pricePaise: number; remaining: number; vegetarian: boolean };
export type Slot = { id: string; label: string; capacity: number; reserved: number; closesAt?: string };
export type OrderStatus = 'confirmed' | 'preparing' | 'ready' | 'collected' | 'cancelled' | 'no_show';
export type PaymentStatus = 'paid' | 'due' | 'partially_paid' | 'waived';
export type Order = { id: string; student: string; status: OrderStatus; totalPaise: number; balancePaise: number; paymentStatus: PaymentStatus; dueAt?: string; slot: Slot; counter: string; pickupCode: string; createdAt: string; expectedReadyAt?: string; lastKitchenUpdate?: string; version: number; items: Array<MenuItem & { quantity: number }> };
export type PaymentEntry = { id: string; orderId: string; amountPaise: number; method: 'counter' | 'online' | 'waiver' | 'refund'; actor: string; reference: string; createdAt: string };
export type MenuResponse = { canteen: string; serviceDate: string; timeZone?: string; menu: MenuItem[]; slots: Slot[] };
