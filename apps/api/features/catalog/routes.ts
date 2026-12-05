import { Router } from 'express';
import type { Store } from '../../db/store.js';
import { config } from '../../config/env.js';
export function catalogRoutes(store:Store){
  const router=Router();
  router.get('/menu',async(_req,res)=>{
    const [menu,slots]=await Promise.all([store.menu(),store.slots()]);
    const serviceDate=new Intl.DateTimeFormat('en-CA',{timeZone:config.CANTEEN_TIMEZONE}).format(new Date(slots[0]?.closesAt ?? Date.now()));
    res.json({canteen:'Main Canteen',serviceDate,timeZone:config.CANTEEN_TIMEZONE,menu,slots});
  });
  return router;
}
