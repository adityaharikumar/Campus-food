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
  router.get('/orders/:id',requireRoles('student','kitchen','admin'),async(req,res)=>{const result=await store.detail(String(req.params.id),req.session.user!.role==='student'?req.session.user!.id:undefined);if('code'in result)return res.status(result.code==='ORDER_NOT_FOUND'?404:403).json({error:result});return res.json(publicOrder(result,req.session.user!.role!=='student'));});
  router.post('/orders/:id/cancellation-requests',requireRoles('student'),async(req,res)=>{const parsed=z.object({reason:z.string().trim().min(3).max(240)}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:'INVALID_REASON',message:'Explain why cancellation help is needed.'}});const result=await store.requestCancellation(String(req.params.id),req.session.user!.id,parsed.data.reason);if('code'in result)return res.status(409).json({error:result});return res.status(201).json(result);});
  router.post('/orders/:id/payment-links',requireRoles('student'),async(req,res)=>{const result=await store.createPaymentLink(String(req.params.id),req.session.user!.id);if('code'in result)return res.status(409).json({error:result});return res.status(201).json(result);});
  router.post('/payments/webhook',async(req,res)=>{const parsed=z.object({token:z.string().min(1),providerReference:z.string().min(1).max(120)}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:'INVALID_WEBHOOK',message:'Payment event is incomplete.'}});const result=await store.settlePaymentLink(parsed.data.token,parsed.data.providerReference);if('code'in result)return res.status(409).json({error:result});return res.json({status:'accepted',orderId:result.id});});
  router.post('/orders/:id/issues',requireRoles('student'),async(req,res)=>{const parsed=z.object({kind:z.enum(['missing_item','delay','collection']),message:z.string().trim().min(3).max(240),itemId:z.string().optional()}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:{code:'INVALID_ISSUE',message:'Select an issue and describe what happened.'}});const result=await store.issue(String(req.params.id),req.session.user!.id,parsed.data.kind,parsed.data.message,parsed.data.itemId);if('code'in result)return res.status(409).json({error:result});return res.status(201).json(result);});
  router.post('/orders/:id/cancel',requireRoles('student'),async(req,res)=>{
    const order=await store.cancel(String(req.params.id),req.session.user!.id);
    if('code' in order) return res.status(order.code==='ORDER_NOT_FOUND'?404:409).json({error:order});
    res.json(publicOrder(order));
  });
  return router;
}
