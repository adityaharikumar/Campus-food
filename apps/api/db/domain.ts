import { randomBytes, randomUUID } from 'node:crypto';
import type { Order, Slot, MenuItem, OrderStatus } from '../shared/types.js';
import type { User } from '../features/session/routes.js';
export type Line = {id:string;quantity:number};
export type Conflict = {code:string;message:string};
export const conflict = (code:string,message:string):Conflict=>({code,message});
export const stockChanged=()=>conflict('STOCK_CHANGED','An item is unavailable in the requested quantity.');
export const slotFull=()=>conflict('SLOT_FULL','That window is full or closed. Choose another time.');
export const invalidState=()=>conflict('INVALID_TRANSITION','Refresh the order and check its current status.');
export const notFound=()=>conflict('ORDER_NOT_FOUND','Order could not be found.');
export const active:OrderStatus[]=['confirmed','preparing','ready'];
export const prior:Partial<Record<OrderStatus,OrderStatus>>={preparing:'confirmed',ready:'preparing',collected:'ready'};
export const replay=(order:Order, fingerprint:string)=>order.fingerprint===fingerprint?
  {...order,replayed:true}:conflict('IDEMPOTENCY_KEY_REUSED','This key was already used for a different cart.');
export function newOrder(user:User,slot:Slot,items:Array<MenuItem & {quantity:number}>,checkoutKey:string,fingerprint:string):Order{
  return {id:'CF-'+randomUUID(),ownerId:user.id,student:user.name,status:'confirmed',totalPaise:items.reduce((sum,i)=>sum+i.pricePaise*i.quantity,0),
    balancePaise:items.reduce((sum,i)=>sum+i.pricePaise*i.quantity,0),paymentStatus:'due',dueAt:new Date(Date.now()+86400000).toISOString(),version:0,
    slot:structuredClone(slot),counter:'Counter 1',pickupCode:randomBytes(4).toString('hex').toUpperCase(),createdAt:new Date().toISOString(),items,checkoutKey,fingerprint};
}
export function publicOrder(order:Order, kitchen=false){
  const {ownerId,checkoutKey,fingerprint,...view}=order;
  return {...view,pickupCode:kitchen?'':view.pickupCode};
}
export interface Store {
 menu():Promise<MenuItem[]>; slots():Promise<Slot[]>; mine(owner:string):Promise<Order[]>; kitchen():Promise<Order[]>;
 createOrder(user:User,items:Line[],slotId:string,key:string,fingerprint:string,paymentChoice?:'pay_later'|'pay_at_counter'):Promise<Order|Conflict>;
 cancel(id:string,owner:string):Promise<Order|Conflict>;transition(id:string,status:OrderStatus,code?:string,expectedVersion?:number,eta?:string,reason?:string):Promise<Order|Conflict>;
 dues(owner:string):Promise<Order[]>; receipt(orderId:string,amountPaise:number,actor:string,reference:string):Promise<Order|Conflict>;
 stock(id:string,remaining:number):Promise<MenuItem|null>;
}
