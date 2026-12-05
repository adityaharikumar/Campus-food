import mongoose from 'mongoose';
import { connectDatabase } from '../apps/api/db/connection.js';
import { MenuItemModel, SlotModel } from '../apps/api/db/models.js';
import { seedMenu, seedSlots } from '../apps/api/db/seed.js';
import { config } from '../apps/api/config/env.js';
// Pass the first window as an ISO instant with an explicit offset.
const first=process.argv[2];
if(!first || !/(Z|[+-]\d\d:\d\d)$/.test(first) || !(Date.parse(first)>Date.now())) throw Error('Pass a future first window, e.g. 2027-01-18T12:00:00+05:30');
const fmt=new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:config.CANTEEN_TIMEZONE});
try {
  if((await connectDatabase()).mode!=='mongodb') throw Error('MongoDB is required to publish a service.');
  for(const item of seedMenu) await MenuItemModel.updateOne({id:item.id},{$setOnInsert:item},{upsert:true});
  for(const [index,template] of seedSlots.entries()){
    const start=new Date(Date.parse(first)+index*1200000), end=new Date(+start+1200000);
    const id='pickup-'+start.toISOString();
    await SlotModel.updateOne({id},{$setOnInsert:{id,label:fmt.format(start)+' – '+fmt.format(end),closesAt:start.toISOString(),capacity:template.capacity,reserved:0}},{upsert:true});
  }
  console.log('Published three pickup windows. Existing reservations and stock were preserved.');
}finally{await mongoose.disconnect();}
