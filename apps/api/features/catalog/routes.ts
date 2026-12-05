import { Router } from 'express';
import type { Store } from '../../db/store.js';
import { config } from '../../config/env.js';
export function catalogRoutes(store:Store){
  const router=Router();
  const handler=async(req: any,res: any)=>{
    const [menu,slots]=await Promise.all([store.menu(),store.slots()]);
    const serviceDate=new Intl.DateTimeFormat('en-CA',{timeZone:config.CANTEEN_TIMEZONE}).format(new Date(slots[0]?.closesAt ?? Date.now()));
    const meal=req.query.meal; const vegetarian=req.query.vegetarian==='true'; const filtered=menu.filter((item:any)=>(!meal||item.meal===meal)&&(!vegetarian||item.vegetarian));
    res.json({canteen:'Main Canteen',serviceDate,timeZone:config.CANTEEN_TIMEZONE,menu:filtered,slots});
  };
  router.get('/menu',handler); router.get('/menus',handler);
  return router;
}
