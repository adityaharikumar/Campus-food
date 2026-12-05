import { randomUUID } from 'node:crypto';
import type { Store, Line } from './domain.js';
import { active, conflict, forbidden, invalidState, newOrder, notFound, prior, replay, slotFull, stockChanged } from './domain.js';
import { seedMenu, seedOrders, demoSlots } from './seed.js';
import type { OrderStatus, Order, Slot } from '../shared/types.js';
import type { User } from '../features/session/routes.js';
export class MemoryStore implements Store {
  private menuData = structuredClone(seedMenu);
  private slotData = demoSlots();
  private orders: Order[] = structuredClone(seedOrders);
  private attempts = new Map<string,Order>();
  private cancellationRequests: Array<{id:string;orderId:string;reason:string;status:'requested'|'approved'|'rejected';createdAt:string}> = [];
  private paymentLinks = new Map<string,{orderId:string;owner:string;expiresAt:string}>();
  private issues: Array<{id:string;orderId:string;owner:string;kind:'missing_item'|'delay'|'collection';message:string;status:'open'|'resolved';createdAt:string;itemId?:string}> = [];
  async menu(){return structuredClone(this.menuData);}
  async slots(){return structuredClone(this.slotData.filter(slot=>slot.closesAt! > new Date().toISOString()));}
  async mine(owner:string){return structuredClone(this.orders.filter(o=>o.ownerId===owner).slice(0,100));}
  async kitchen(){return structuredClone(this.orders.filter(o=>active.includes(o.status)).slice().reverse().slice(0,100));}
  async createOrder(user:User,items:Line[],slotId:string,key:string,fingerprint:string,paymentChoice='pay_later'){
    const attempt=JSON.stringify([user.id,key]);
    const previous=this.attempts.get(attempt);
    if(previous) return replay(previous,fingerprint);
    const slot=this.slotData.find(s=>s.id===slotId);
    if(!slot || slot.paused || slot.reserved>=slot.capacity || slot.closesAt! <= new Date().toISOString() || (slot.cutoffAt&&slot.cutoffAt<=new Date().toISOString())) return slotFull();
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
    order.status='cancelled'; order.timeline?.push({at:new Date().toISOString(),actor:owner,type:'cancelled',status:'cancelled'});
    this.slotData.find(s=>s.id===order.slot.id)!.reserved--;
    for(const line of order.items) this.menuData.find(p=>p.id===line.id)!.remaining+=line.quantity;
    return structuredClone(order);
  }
  async transition(id:string,status:OrderStatus,code?:string,expectedVersion?:number,eta?:string,_reason?:string,packedItemIds?:string[]){
    const order=this.orders.find(o=>o.id===id);
    if(!order || order.status!==prior[status] || (expectedVersion!==undefined&&order.version!==expectedVersion) || (status==='collected' && order.pickupCode!==code)) return invalidState();
    if(status==='ready' && order.items.length>1 && (!packedItemIds || order.items.some(item=>!packedItemIds.includes(item.id)))) return conflict('PACKING_INCOMPLETE','Pack every item before marking the order ready.');
    order.status=status;
    order.version+=1; order.lastKitchenUpdate=new Date().toISOString(); if(eta) order.expectedReadyAt=eta;
    if(status==='ready') order.packedItemIds=packedItemIds??order.items.map(item=>item.id);
    order.timeline?.push({at:order.lastKitchenUpdate,actor:'kitchen',type:status,status,message:eta?`Expected ready ${eta}`:undefined});
    return structuredClone(order);
  }
  async dues(owner:string){return structuredClone(this.orders.filter(o=>o.ownerId===owner&&o.balancePaise>0));}
  async receipt(orderId:string,amountPaise:number,_actor:string,_reference:string){
    const order=this.orders.find(o=>o.id===orderId); if(!order) return notFound(); if(amountPaise<1||amountPaise>order.balancePaise) return {code:'PAYMENT_EXCEEDS_BALANCE',message:'Payment exceeds the open balance.'};
    order.balancePaise-=amountPaise; order.paymentStatus=order.balancePaise===0?'paid':'partially_paid'; return structuredClone(order);
  }
  async detail(id:string,owner?:string){const order=this.orders.find(o=>o.id===id);if(!order)return notFound();if(owner&&order.ownerId!==owner)return forbidden();return structuredClone(order);}
  async requestCancellation(id:string,owner:string,reason:string){const order=this.orders.find(o=>o.id===id&&o.ownerId===owner);if(!order)return notFound();if(order.status==='cancelled'||order.status==='collected')return invalidState();const request={id:'CR-'+randomUUID(),orderId:id,reason,status:'requested' as const,createdAt:new Date().toISOString()};this.cancellationRequests.unshift(request);return request;}
  async adminCancel(id:string,actor:string,reason:string){const order=this.orders.find(o=>o.id===id);if(!order)return notFound();if(order.status==='collected'||order.status==='cancelled')return invalidState();const wasPreparing=order.status==='preparing';order.status='cancelled';order.timeline?.push({at:new Date().toISOString(),actor,type:'admin_cancelled',status:'cancelled',message:reason});if(!wasPreparing){const slot=this.slotData.find(s=>s.id===order.slot.id);if(slot&&slot.reserved>0)slot.reserved--;for(const line of order.items)this.menuData.find(p=>p.id===line.id)!.remaining+=line.quantity;}return structuredClone(order);}
  async createPaymentLink(id:string,owner:string){const order=this.orders.find(o=>o.id===id&&o.ownerId===owner);if(!order)return notFound();if(order.balancePaise<=0)return conflict('NO_BALANCE','There is no outstanding balance.');const token=randomUUID();const expiresAt=new Date(Date.now()+30*60*1000).toISOString();this.paymentLinks.set(token,{orderId:id,owner,expiresAt});return {id:token,url:`/pay/${token}`,expiresAt};}
  async settlePaymentLink(token:string,reference:string){const link=this.paymentLinks.get(token);if(!link||link.expiresAt<=new Date().toISOString())return conflict('PAYMENT_LINK_EXPIRED','This payment link has expired.');const order=this.orders.find(o=>o.id===link.orderId&&o.ownerId===link.owner);if(!order)return notFound();order.balancePaise=0;order.paymentStatus='paid';order.timeline?.push({at:new Date().toISOString(),actor:'provider',type:'payment',message:reference});this.paymentLinks.delete(token);return structuredClone(order);}
  async pauseSlot(id:string,reason:string){const slot=this.slotData.find(s=>s.id===id);if(!slot)return conflict('SLOT_NOT_FOUND','Pickup slot not found.');slot.paused=true;slot.pauseReason=reason;return structuredClone(slot);}
  async issue(orderId:string,owner:string,kind:'missing_item'|'delay'|'collection',message:string,itemId?:string){const order=this.orders.find(o=>o.id===orderId&&o.ownerId===owner);if(!order)return notFound();const issue={id:'IS-'+crypto.randomUUID(),orderId,owner,kind,message,status:'open' as const,createdAt:new Date().toISOString(),itemId};this.issues.unshift(issue);return issue;}
  async closeout(){const all=this.orders;return {collections:all.filter(o=>o.status==='collected').length,onlinePayments:all.filter(o=>o.paymentStatus==='paid').reduce((n,o)=>n+o.totalPaise,0),outstanding:all.reduce((n,o)=>n+o.balancePaise,0),cancelled:all.filter(o=>o.status==='cancelled').length};}
  async stock(id:string,remaining:number){
    const item=this.menuData.find(p=>p.id===id);
    if(!item) return null;
    item.remaining=remaining;
    return structuredClone(item);
  }
}
