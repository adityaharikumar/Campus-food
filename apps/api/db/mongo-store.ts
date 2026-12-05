import mongoose from 'mongoose';
import { MenuItemModel as Menu, SlotModel as Slots, OrderModel as Orders } from './models.js';
import { active, invalidState, newOrder, notFound, prior, replay, slotFull, stockChanged } from './domain.js';
import type { Conflict, Line, Store } from './domain.js';
import type { MenuItem, Order, Slot, OrderStatus } from '../shared/types.js';
import type { User } from '../features/session/routes.js';
const fields={_id:0,__v:0};
class Rejected extends Error {constructor(readonly conflict:Conflict){super(conflict.message);}}
async function transaction<T>(write:(session:mongoose.ClientSession)=>Promise<T>):Promise<T|Conflict>{
  try{return await mongoose.connection.transaction(write,{readPreference:'primary',writeConcern:{w:'majority'},maxCommitTimeMS:5000});}
  catch(error){if(error instanceof Rejected) return error.conflict;throw error;}
}
export class MongoStore implements Store {
  menu(){return Menu.find({},fields).sort({id:1}).lean<MenuItem[]>().exec();}
  slots(){return Slots.find({closesAt:{$gt:new Date().toISOString()}},fields).sort({closesAt:1}).limit(48).lean<Slot[]>().exec();}
  mine(ownerId:string){return Orders.find({ownerId},fields).sort({createdAt:-1}).limit(100).lean<Order[]>().exec();}
  kitchen(){return Orders.find({status:{$in:active}},fields).sort({createdAt:1}).limit(100).lean<Order[]>().exec();}
  async createOrder(user:User,items:Line[],slotId:string,key:string,fingerprint:string,paymentChoice='pay_later'){
    const lookup={ownerId:user.id,checkoutKey:key};
    try{
      return await transaction(async session=>{
        const existing=await Orders.findOne(lookup,fields).session(session).lean<Order>();
        if(existing) return replay(existing,fingerprint);
        const slot=await Slots.findOneAndUpdate({id:slotId,closesAt:{$gt:new Date().toISOString()},$expr:{$lt:['$reserved','$capacity']}},
          {$inc:{reserved:1}},{new:true,session,projection:fields}).lean<Slot>();
        if(!slot) throw new Rejected(slotFull());
        const lines=[];
        for(const line of items){
          const product=await Menu.findOneAndUpdate({id:line.id,remaining:{$gte:line.quantity}},
            {$inc:{remaining:-line.quantity}},{session,projection:fields}).lean<MenuItem>();
          if(!product) throw new Rejected(stockChanged());
          lines.push({...product,quantity:line.quantity});
        }
        const order=newOrder(user,slot,lines,key,fingerprint); if(paymentChoice==='pay_at_counter'){order.balancePaise=0;order.paymentStatus='paid';}
        await Orders.create([order],{session});
        return order;
      });
    }catch(error){
      if(error instanceof mongoose.mongo.MongoServerError && error.code===11000){
        const existing=await Orders.findOne(lookup,fields).lean<Order>();
        if(existing) return replay(existing,fingerprint);
      }
      throw error;
    }
  }
  cancel(id:string,ownerId:string){
    return transaction(async session=>{
      const order=await Orders.findOneAndUpdate({id,ownerId,status:'confirmed'},{$set:{status:'cancelled'}},{new:true,session,projection:fields}).lean<Order>();
      if(!order){
        const exists=await Orders.exists({id,ownerId}).session(session);
        throw new Rejected(exists?invalidState():notFound());
      }
      const slot=await Slots.updateOne({id:order.slot.id,reserved:{$gt:0}},{$inc:{reserved:-1}},{session});
      if(slot.modifiedCount!==1) throw new Rejected(invalidState());
      for(const line of order.items){
        const result=await Menu.updateOne({id:line.id},{$inc:{remaining:line.quantity}},{session});
        if(result.modifiedCount!==1) throw new Rejected(invalidState());
      }
      return order;
    });
  }
  async transition(id:string,status:OrderStatus,code?:string,expectedVersion?:number,eta?:string){
    const filter={id,status:prior[status],...(status==='collected'?{pickupCode:code}:{}),...(expectedVersion===undefined?{}:{version:expectedVersion})};
    return await Orders.findOneAndUpdate(filter,{$set:{status,lastKitchenUpdate:new Date().toISOString(),...(eta?{expectedReadyAt:eta}:{})},$inc:{version:1}},{new:true,projection:fields}).lean<Order>() ?? invalidState();
  }
  async dues(owner:string){return Orders.find({ownerId:owner,balancePaise:{$gt:0}},fields).sort({createdAt:-1}).lean<Order[]>().exec();}
  async receipt(orderId:string,amountPaise:number,_actor:string,_reference:string){
    const order=await Orders.findOneAndUpdate({id:orderId,balancePaise:{$gte:amountPaise,$gt:0}},{$inc:{balancePaise:-amountPaise}},{new:true,projection:fields}).lean<Order>();
    if(order){const paymentStatus=order.balancePaise===0?'paid':'partially_paid'; const updated=await Orders.findOneAndUpdate({id:order.id},{$set:{paymentStatus}},{new:true,projection:fields}).lean<Order>(); return updated ?? invalidState();}
    return (await Orders.exists({id:orderId}))?{code:'PAYMENT_EXCEEDS_BALANCE',message:'Payment exceeds the open balance.'}:notFound();
  }
  stock(id:string,remaining:number){return Menu.findOneAndUpdate({id},{$set:{remaining}},{new:true,projection:fields}).lean<MenuItem>().exec();}
}
