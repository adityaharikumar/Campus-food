import type { MenuItem, Order, Slot } from '../shared/types.js';

export const seedMenu: MenuItem[] = [
  { id: 'dosa', name: 'Masala dosa', description: 'Crisp dosa, potato masala, sambar and chutney', pricePaise: 8500, remaining: 18, vegetarian: true, meal:'breakfast', portion:'regular', allergens:['milk'], options:[{id:'large',label:'Large portion',extraPaise:1500}] },
  { id: 'thali', name: 'South Indian thali', description: 'Rice, two curries, dal, curd and seasonal sides', pricePaise: 12000, remaining: 10, vegetarian: true, meal:'lunch', portion:'regular', allergens:['milk'] },
  { id: 'lemon-rice', name: 'Lemon rice bowl', description: 'Tempered rice with peanuts, papad and seasonal pickle', pricePaise: 6500, remaining: 24, vegetarian: true, meal:'lunch', portion:'regular', allergens:['peanuts'] },
  { id: 'coffee', name: 'Filter coffee', description: 'Freshly brewed South Indian filter coffee', pricePaise: 3000, remaining: 40, vegetarian: true, meal:'snacks', portion:'regular', allergens:['milk'] },
];
export const seedSlots: Slot[] = [
  { id: 'slot-1200', label: '12:00 - 12:20', capacity: 20, reserved: 11 },
  { id: 'slot-1220', label: '12:20 - 12:40', capacity: 20, reserved: 15 },
  { id: 'slot-1240', label: '12:40 - 1:00', capacity: 20, reserved: 8 },
];
export const seedOrders: Order[] = [
  { id: 'CF-1842', student: 'Arjun Mehta', status: 'preparing', totalPaise: 11500, balancePaise: 11500, paymentStatus: 'due', dueAt: '2027-01-19T09:00:00+05:30', version: 0, slot: seedSlots[0], counter: 'Counter 1', pickupCode: '7K4M', createdAt: '11:42 AM', items: [{ ...seedMenu[0], quantity: 1 }, { ...seedMenu[3], quantity: 1 }] },
  { id: 'CF-1841', student: 'Nisha Rao', status: 'confirmed', totalPaise: 12000, balancePaise: 12000, paymentStatus: 'due', dueAt: '2027-01-19T09:00:00+05:30', version: 0, slot: seedSlots[1], counter: 'Counter 1', pickupCode: '3P9Q', createdAt: '11:38 AM', items: [{ ...seedMenu[1], quantity: 1 }] },
  { id: 'CF-1839', student: 'Kabir Singh', status: 'ready', totalPaise: 6500, balancePaise: 6500, paymentStatus: 'due', dueAt: '2027-01-19T09:00:00+05:30', version: 0, slot: seedSlots[0], counter: 'Counter 1', pickupCode: 'A2T8', createdAt: '11:30 AM', items: [{ ...seedMenu[2], quantity: 1 }] },
];

export function demoSlots():Slot[] {
  const first = Math.ceil(Date.now()/1200000)*1200000+1200000;
  const time = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'});
  return seedSlots.map((slot,i)=>{
    const start=new Date(first+i*1200000);
    return {...slot,closesAt:start.toISOString(),label:time.format(start)+' – '+time.format(new Date(+start+1200000))};
  });
}
