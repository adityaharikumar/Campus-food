import { Router } from 'express';
import { z } from 'zod';
import type { Store } from '../../db/store.js';
import { publicOrder } from '../../db/domain.js';
import { requireRoles } from '../session/auth.js';
const schema=z.object({items:z.array(z.object({id:z.string().min(1).max(100),quantity:z.number().int().min(1).max(99)})).min(1).max(30),slotId:z.string().min(1).max(100),paymentChoice:z.enum(['pay_later','pay_at_counter']).default('pay_later')});
export function orderRoutes(store:Store){
  const router=Router();
  router.get('/orders/mine',requireRoles('student'),async(req,res)=>{
    res.json({orders:(await store.mine(req.session.user!.id)).map(o=>publicOrder(o))});
  });
  router.post('/orders',requireRoles('student'),async(req,res)=>{
    const parsed=schema.safeParse(req.body);
    const key=req.header('Idempotency-Key');
    if(!parsed.success || new Set(parsed.data.items.map(i=>i.id)).size!==parsed.data.items.length)
      return res.status(400).json({error:{code:'INVALID_INPUT',message:'Choose a window and a valid quantity for each item.'}});
    if(!key || key.length>128) return res.status(400).json({error:{code:'MISSING_IDEMPOTENCY_KEY',message:'A checkout key of up to 128 characters is required.'}});
    const items=parsed.data.items.sort((a,b)=>a.id.localeCompare(b.id));
    const {slotId,paymentChoice}=parsed.data;
    const order=await store.createOrder(req.session.user!,items,slotId,key,JSON.stringify({items,slotId,paymentChoice}),paymentChoice);
    if('code' in order) return res.status(409).json({error:order});
    res.status(order.replayed?200:201).json(publicOrder(order));
  });
  router.get('/me/dues',requireRoles('student'),async(req,res)=>res.json({orders:await store.dues(req.session.user!.id)}));
  router.post('/orders/:id/cancel',requireRoles('student'),async(req,res)=>{
    const order=await store.cancel(String(req.params.id),req.session.user!.id);
    if('code' in order) return res.status(order.code==='ORDER_NOT_FOUND'?404:409).json({error:order});
    res.json(publicOrder(order));
  });
  return router;
}
