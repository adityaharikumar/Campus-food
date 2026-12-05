import {useEffect,useState} from 'react';
import {request,post} from '../../lib/api';
import {KitchenWorkspace} from './KitchenWorkspace';
import type {Order} from '../../shared/types';
export default function KitchenDashboard(){
  const [orders,setOrders]=useState<Order[]|null>(null),[error,setError]=useState('');
  async function refresh(){try{setOrders((await request<{orders:Order[]}>('/kitchen/orders')).orders);}catch{setError('Could not load kitchen tickets.');}}
  useEffect(()=>{void refresh();const t=setInterval(()=>{if(!document.hidden)void refresh();},10000);return()=>clearInterval(t);},[]);
  async function action(id:string,action:'start'|'ready'|'collect',pickupCode?:string,extra?:{expectedVersion?:number;eta?:string;packedItemIds?:string[]}){
    setError('');try{await post('/kitchen/orders/'+id+'/status',{action,pickupCode,paid:action==='collect',...extra});}catch(e){setError(e instanceof Error?e.message:'Update failed.');}await refresh();
  }
  return <div className="content">{error&&<p role="alert">{error} <button onClick={()=>void refresh()}>Retry</button></p>}{orders?<KitchenWorkspace orders={orders} refresh={()=>void refresh()} action={action}/>:<p>Loading tickets...</p>}</div>;
}
