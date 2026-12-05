import mongoose from 'mongoose';
const menuFields = { id:String, name:String, description:String, pricePaise:Number, remaining:Number, vegetarian:Boolean, meal:String, portion:String, allergens:[String], options:[new mongoose.Schema({id:String,label:String,extraPaise:Number},{_id:false})] };
const slotFields = {id:String,label:String,capacity:Number,reserved:Number,opensAt:String,closesAt:String,cutoffAt:String,paused:Boolean,pauseReason:String};
const menuSchema = new mongoose.Schema({...menuFields,id:{type:String,unique:true,required:true}});
const slotsSchema = new mongoose.Schema({...slotFields,id:{type:String,unique:true,required:true}});
const orderSchema = new mongoose.Schema({
  id:{type:String,unique:true,required:true},ownerId:String,student:String,status:String,totalPaise:Number,balancePaise:Number,paymentStatus:String,dueAt:String,version:{type:Number,default:0},expectedReadyAt:String,lastKitchenUpdate:String,paymentLinkToken:String,paymentLinkExpiresAt:String,
  slot:new mongoose.Schema(slotFields,{_id:false}),counter:String,pickupCode:String,pickupTokenVersion:Number,createdAt:String,cancellationDeadline:String,packedItemIds:[String],timeline:[new mongoose.Schema({at:String,actor:String,type:String,message:String,status:String},{_id:false})],
  checkoutKey:String,fingerprint:String,items:[new mongoose.Schema({...menuFields,quantity:Number},{_id:false})]
});
orderSchema.index({ownerId:1,checkoutKey:1},{unique:true,partialFilterExpression:{ownerId:{$type:'string'},checkoutKey:{$type:'string'}}});
orderSchema.index({ownerId:1,createdAt:-1});
orderSchema.index({status:1,createdAt:1});
export const MenuItemModel = mongoose.model('MenuItem',menuSchema);
export const SlotModel = mongoose.model('PickupSlot',slotsSchema);
export const OrderModel = mongoose.model('Order',orderSchema);
