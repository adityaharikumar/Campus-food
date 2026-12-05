import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {loadWorkspace,post,type User} from '../../lib/api';
import type {MenuResponse,Order} from '../../shared/types';
import {StudentWorkspace} from './StudentWorkspace';
import {ConfirmationCard} from '../orders/ConfirmationCard';
const message=(e:unknown)=>e instanceof Error?e.message:'Please try again.';
type Draft={cart:Record<string,number>;slotId:string;attempt?:{body:string;key:string}};
export default function CustomerDashboard({user}:{user:User}){
  const storage='campus-food:cart:'+user.id;
  const [draft,setDraft]=useState<Draft>(()=>{try{const saved=JSON.parse(sessionStorage.getItem(storage)??'null');if(saved?.cart && typeof saved.slotId==='string')return saved;}catch{}return {cart:{},slotId:''};});
  const [data,setData]=useState<MenuResponse|null>(null),[orders,setOrders]=useState<Order[]>([]),[dues,setDues]=useState<Order[]>([]);
  const [paymentChoice,setPaymentChoice]=useState<'pay_later'|'pay_at_counter'>('pay_later');
  const [confirmed,setConfirmed]=useState<Order|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const submitting=useRef(false),requestId=useRef(0);
  const persist=(next:Draft)=>{sessionStorage.setItem(storage,JSON.stringify(next));setDraft(next);};
  const refresh=useCallback(async()=>{
    const id=++requestId.current;
    try{const w=await loadWorkspace(user.role);if(id===requestId.current){setData(w.data);setOrders(w.orders);setDues(w.dues);}}
    catch(e){if(id===requestId.current)setError(message(e));}
  },[user.role]);
  useEffect(()=>{void refresh();const t=setInterval(()=>{if(!document.hidden)void refresh();},user.role==='kitchen'?10000:30000);
    return ()=>{clearInterval(t);requestId.current++;};},[refresh,user.role]);
  const cartLines=useMemo(()=>data?.menu.filter(i=>draft.cart[i.id]>0).map(i=>({...i,quantity:draft.cart[i.id]}))??[],[data,draft.cart]);
  const slotId=draft.slotId||data?.slots.find(s=>s.capacity>s.reserved)?.id||'';
  const changeQty=(id:string,delta:number)=>{if(submitting.current)return;setDraft(prev=>{
    const stock=data?.menu.find(i=>i.id===id)?.remaining??0;
    const next={cart:{...prev.cart,[id]:Math.max(0,Math.min(stock,99,(prev.cart[id]??0)+delta))},slotId};
    sessionStorage.setItem(storage,JSON.stringify(next));return next;
  });};
  async function placeOrder(){
    if(submitting.current)return;
    submitting.current=true;setBusy(true);setError('');
    try{
      const payload={slotId,paymentChoice,items:cartLines.map(({id,quantity})=>({id,quantity})).sort((a,b)=>a.id.localeCompare(b.id))};
      const body=JSON.stringify(payload);
      const key=draft.attempt?.body===body?draft.attempt.key:crypto.randomUUID();
      persist({...draft,slotId,attempt:{body,key}});
      const order=await post<Order>('/orders',payload,{'Idempotency-Key':key});
      persist({cart:{},slotId:''});setConfirmed(order);
    }catch(e){setError(message(e));await refresh();}
    finally{submitting.current=false;setBusy(false);}
  }
  async function mutate(path:string,body:unknown={}){
    setError('');try{await post(path,body);await refresh();}catch(e){setError(message(e));}
  }
  if(confirmed)return <ConfirmationCard order={confirmed} onBack={()=>{setConfirmed(null);void refresh();}}/>;
  return <><div className="content">{error&&<div className="alert" role="alert">{error}<button className="text-button" onClick={()=>{setError('');void refresh();}}>Refresh</button></div>}
    {!data?<p role="status">Loading workspace…</p> : 
      <StudentWorkspace data={data} cart={draft.cart} cartLines={cartLines} slotId={slotId} setSlotId={id=>{if(!submitting.current)persist({...draft,slotId:id,attempt:undefined});}} total={cartLines.reduce((sum,i)=>sum+i.pricePaise*i.quantity,0)} changeQty={changeQty} placeOrder={placeOrder} busy={busy} paymentChoice={paymentChoice} setPaymentChoice={setPaymentChoice} orders={orders} dues={dues} onCancel={id=>mutate('/orders/'+id+'/cancel')} onCancelRequest={id=>mutate('/orders/'+id+'/cancellation-requests',{reason:'Please review this cancellation request.'})} onIssue={id=>mutate('/orders/'+id+'/issues',{kind:'collection',message:'I need help with this order.'})} onPaymentLink={async id=>{try{const link=await post<{url:string}>('/orders/'+id+'/payment-links');setError(`Payment link ready: ${link.url}`);}catch(e){setError(message(e));}}}/>}</div></>;
}
