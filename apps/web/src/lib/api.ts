import {portal} from '../app/portal';
import type { MenuResponse, Order, Role } from '../shared/types';
export type User={id:string; name:string;role:Role};
export type Session={user:User|null;preview:boolean};
export async function request<T>(path:string,options:RequestInit={}):Promise<T>{
  const response=await fetch('/api'+path,{...options,headers:{...options.headers,'X-Campus-Portal':portal}});
  if(response.status===204) return undefined as T;
  const body=await response.json();
  if(!response.ok) throw new Error(body.error?.message ?? 'Request failed. Please try again.');
  return body as T;
}
export const post=<T,>(path:string,body:unknown={},headers:Record<string,string>={})=>request<T>(path,{
  method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)
});
export async function loadWorkspace(role:Role){
  const [data,orders]=await Promise.all([
    request<MenuResponse>('/menu'),
    role==='admin'?Promise.resolve({orders:[] as Order[]}):request<{orders:Order[]}>(role==='kitchen'?'/kitchen/orders':'/orders/mine')
  ]);
  const dues=role==='student'?(await request<{orders:Order[]}>('/me/dues')).orders:[];
  return {data,orders:orders.orders,dues};
}
