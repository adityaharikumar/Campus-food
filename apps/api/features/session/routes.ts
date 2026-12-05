import { Router } from 'express';
import { z } from 'zod';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import type { DatabaseMode } from '../../db/connection.js';
import { config, isProduction, previewEnabled } from '../../config/env.js';
import { authenticate } from './accounts.js';
import type { Role } from '../../../../packages/contracts/types.js';
export type User = { id:string; name:string; role:Role; canteenId?:string };
declare module 'express-session' { interface SessionData { user?: User } }
const email = z.string().trim().email().max(254).transform(value => value.toLowerCase());
const demoLogin = z.object({email, role:z.enum(['student','kitchen','admin']).default('student')}).strict();
const credentials = z.object({email, password:z.string().min(1).max(256)}).strict();
export function sessionRoutes(mode:DatabaseMode) {
  const router = Router();
  const demo = previewEnabled && mode === 'memory';
  router.get('/session',(req,res)=>res.json({user:req.session.user ?? null, preview:demo}));
  router.post('/session/login',rateLimit({windowMs:60000,limit:30}),async(req,res,next)=>{
    let user:User|null;
    if(demo){
      const input=demoLogin.safeParse(req.body);
      if(!input.success) return res.status(400).json({error:{message:'Choose a demo account.'}});
      const {email,role}=input.data;
      user={id:email,name:email.split('@')[0],role,canteenId:role==='student'?undefined:'main-canteen'};
    }else{
      const input=credentials.safeParse(req.body);
      if(!input.success || mode!=='mongodb') return res.status(400).json({error:{message:'Enter your email and password.'}});
      user=await authenticate(input.data.email,input.data.password);
      if(!user) return res.status(401).json({error:{message:'Email or password is incorrect.'}});
    }
    const portal=req.get('X-Campus-Portal');
    if(portal && user.role!==portal) return res.status(403).json({error:{code:'WRONG_PORTAL',message:'This account belongs to a different workspace.'}});
    req.session.regenerate(err=>{
      if(err) return next(err);
      req.session.user=user!;
      req.session.save(err=>err?next(err):res.status(201).json({user}));
    });
  });
  router.post('/session/logout',(req,res,next)=>req.session.destroy(err=>err?next(err):res.clearCookie(({student:'campus.customer',kitchen:'campus.kitchen',admin:'campus.admin'} as Record<string,string>)[req.get('X-Campus-Portal')??'']??'connect.sid',{path:'/'}).status(204).end()));
  return router;
}
export const sessionOptions = (mode:DatabaseMode) => ({
  secret: config.SESSION_SECRET || 'local-development-only-change-me', resave:false,saveUninitialized:false,
  ...(mode==='mongodb'?{store:MongoStore.create({client:mongoose.connection.getClient(), collectionName:'sessions',ttl:28800,touchAfter:300})}:{}),
  cookie:{httpOnly:true,sameSite:'lax' as const,secure:isProduction,maxAge:28800000}
});
