import type { Store, Line } from './domain.js';
import { active, invalidState, newOrder, notFound, prior, replay, slotFull, stockChanged } from './domain.js';
import { seedMenu, seedOrders, demoSlots } from './seed.js';
import type { OrderStatus, Order } from '../shared/types.js';
import type { User } from '../features/session/routes.js';
export class MemoryStore implements Store {
  private menuData = structuredClone(seedMenu);
  private slotData = demoSlots();
  private orders: Order[] = structuredClone(seedOrders);
  private attempts = new Map<string,Order>();
  async menu(){return structuredClone(this.menuData);}
  async slots(){return structuredClone(this.slotData.filter(slot=>slot.closesAt! > new Date().toISOString()));}
  async mine(owner:string){return structuredClone(this.orders.filter(o=>o.ownerId===owner).slice(0,100));}
  async kitchen(){return structuredClone(this.orders.filter(o=>active.includes(o.status)).slice().reverse().slice(0,100));}
  async createOrder(user:User,items:Line[],slotId:string,key:string,fingerprint:string,paymentChoice='pay_later'){
    const attempt=JSON.stringify([user.id,key]);
    const previous=this.attempts.get(attempt);
    if(previous) return replay(previous,fingerprint);
    const slot=this.slotData.find(s=>s.id===slotId);
    if(!slot || slot.reserved>=slot.capacity || slot.closesAt! <= new Date().toISOString()) return slotFull();
    const lines=[];
    for(const line of items){
      const product=this.menuData.find(p=>p.id===line.id);
      if(!product || product.remaining<line.quantity) return stockChanged();
      lines.push({...product,quantity:line.quantity});
    }
    for(const line of lines) this.menuData.find(p=>p.id===line.id)!.remaining-=line.quantity;
    slot.reserved++;
    const order=newOrder(user,slot,lines,key,fingerprint); if(paymentChoice==='pay_at_counter'){order.balancePaise=0;order.paymentStatus='paid';}
    this.orders.unshift(order);
    this.attempts.set(attempt,order);
    return structuredClone(order);
  }
  async cancel(id:string,owner:string){
    const order=this.orders.find(o=>o.id===id && o.ownerId===owner);
    if(!order) return notFound();
    if(order.status!=='confirmed') return invalidState();
    order.status='cancelled';
    this.slotData.find(s=>s.id===order.slot.id)!.reserved--;
    for(const line of order.items) this.menuData.find(p=>p.id===line.id)!.remaining+=line.quantity;
    return structuredClone(order);
  }
  async transition(id:string,status:OrderStatus,code?:string,expectedVersion?:number,eta?:string){
    const order=this.orders.find(o=>o.id===id);
    if(!order || order.status!==prior[status] || (expectedVersion!==undefined&&order.version!==expectedVersion) || (status==='collected' && order.pickupCode!==code)) return invalidState();
    order.status=status;
    order.version+=1; order.lastKitchenUpdate=new Date().toISOString(); if(eta) order.expectedReadyAt=eta;
    return structuredClone(order);
  }
  async dues(owner:string){return structuredClone(this.orders.filter(o=>o.ownerId===owner&&o.balancePaise>0));}
  async receipt(orderId:string,amountPaise:number,_actor:string,_reference:string){
    const order=this.orders.find(o=>o.id===orderId); if(!order) return notFound(); if(amountPaise<1||amountPaise>order.balancePaise) return {code:'PAYMENT_EXCEEDS_BALANCE',message:'Payment exceeds the open balance.'};
    order.balancePaise-=amountPaise; order.paymentStatus=order.balancePaise===0?'paid':'partially_paid'; return structuredClone(order);
  }
  async stock(id:string,remaining:number){
    const item=this.menuData.find(p=>p.id===id);
    if(!item) return null;
    item.remaining=remaining;
    return structuredClone(item);
  }
}
