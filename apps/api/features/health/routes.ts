import { Router } from 'express';
import mongoose from 'mongoose';
import type { DatabaseConnection } from '../../db/connection.js';
export function healthRoutes(database:DatabaseConnection){
  const router=Router();
  router.get('/health',(_req,res)=>res.json({status:'ok',service:'campus-food-api',database:database.mode}));
  router.get('/ready',(_req,res)=>{
    const ready=database.mode==='memory'||mongoose.connection.readyState===1;
    res.status(ready?200:503).json({status:ready?'ready':'unavailable',database:database.mode});
  });
  return router;
}
