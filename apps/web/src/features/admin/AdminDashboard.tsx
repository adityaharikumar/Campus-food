import {useEffect,useState} from 'react';
import {request} from '../../lib/api';
import type {MenuResponse} from '../../shared/types';
import {AdminWorkspace} from './AdminWorkspace';
export default function AdminDashboard(){
  const [data,setData]=useState<MenuResponse|null>(null),[error,setError]=useState(''),[low,setLow]=useState(false);
  async function refresh(){try{setData(await request<MenuResponse>('/admin/overview'));setError('');}catch{setError('Could not load service availability.');}}
  useEffect(()=>{void refresh();},[]);
  return <div className="content">{error&&<p role="alert">{error}</p>}{data&&<div className="kitchen-summary"><div><span className="label">PORTIONS LEFT</span><strong>{data.menu.reduce((n,i)=>n+i.remaining,0)}</strong></div><div><span className="label">OPEN PICKUP SPACES</span><strong>{data.slots.reduce((n,s)=>n+s.capacity-s.reserved,0)}</strong></div><div><label><input type="checkbox" checked={low} onChange={e=>setLow(e.target.checked)}/> Show only low stock (10 portions or fewer)</label></div></div>}<AdminWorkspace data={data&&{...data,menu:data.menu.filter(i=>!low||i.remaining<=10)}} refresh={()=>void refresh()}/></div>;
}
