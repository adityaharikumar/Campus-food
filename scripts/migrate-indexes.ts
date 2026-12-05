import mongoose from 'mongoose';
import {connectDatabase} from '../apps/api/db/connection.js';
import {OrderModel} from '../apps/api/db/models.js';
try{
  if((await connectDatabase()).mode!=='mongodb') throw Error('A persistent database is required.');
  await OrderModel.createIndexes();
  const indexes=await OrderModel.collection.indexes();
  for(const index of indexes){
    if(index.unique && (JSON.stringify(index.key)===JSON.stringify({'slot.id':1}) || JSON.stringify(index.key)===JSON.stringify({student:1,checkoutKey:1}))){
      await OrderModel.collection.dropIndex(index.name!);
      console.log('Removed obsolete order index:',index.name);
    }
  }
  console.log('Order indexes are current. Historical orders retain their original ownership information.');
}finally{await mongoose.disconnect();}
