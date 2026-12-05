export type Role = 'student' | 'kitchen' | 'admin';
export type MenuItem = { id: string; name: string; description: string; pricePaise: number; remaining: number; vegetarian: boolean };
export type Slot = { id: string; label: string; capacity: number; reserved: number; closesAt?: string };
export type OrderStatus = 'confirmed' | 'preparing' | 'ready' | 'collected' | 'cancelled';
export type Order = { id: string; student: string; status: OrderStatus; totalPaise: number; slot: Slot; counter: string; pickupCode: string; createdAt: string; items: Array<MenuItem & { quantity: number }> };
export type MenuResponse = { canteen: string; serviceDate: string; timeZone?: string; menu: MenuItem[]; slots: Slot[] };
