import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
// A different active staging session and student identity for every VU.
const users=new SharedArray('staging sessions',()=>JSON.parse(open(__ENV.SESSIONS_FILE||'./sessions.json')));
const peak=Number(__ENV.PEAK_USERS||10000),base=__ENV.BASE_URL;
if(!base || users.length<peak || new Set(users.map(u=>u.studentId)).size<peak) throw Error('Supply a staging URL and distinct seeded student sessions for the target concurrency.');
const failed=new Rate('unexpected_flow_errors'),created=new Counter('orders_created'),conflicts=new Counter('business_conflicts');
export const options={scenarios:{lunch:{executor:'ramping-vus',startVUs:0,stages:[
  {duration:__ENV.RAMP||'5m',target:peak},{duration:__ENV.HOLD||'10m',target:peak},{duration:'1m',target:0}]}},
  thresholds:{unexpected_flow_errors:['rate<0.01'],'http_req_duration{operation:menu}':['p(95)<500'],'http_req_duration{operation:checkout}':['p(95)<1500']}};
export default function(){
  const id=exec.vu.idInTest, user=users[id-1],headers={Cookie:'connect.sid='+user.cookie,'Content-Type':'application/json'};
  const opts=operation=>({headers,tags:{operation}});
  const menu=http.get(base+'/api/menu',opts('menu'));
  if(!check(menu,{'menu loads':r=>r.status===200})){failed.add(true);sleep(5);return;}
  const history=http.get(base+'/api/orders/mine',opts('history'));
  let bad=history.status!==200;
  if(id%10===0 && exec.vu.iterationInScenario===0){
    const menuData=menu.json(),item=menuData.menu.find(i=>i.remaining>0),slot=menuData.slots.find(s=>s.reserved<s.capacity);
    if(item && slot){
      const payload=JSON.stringify({slotId:slot.id,items:[{id:item.id,quantity:1}]});
      const opt={headers:{...headers,'Idempotency-Key':__ENV.RUN_ID+'-'+id},tags:{operation:'checkout'}};
      const result=http.post(base+'/api/orders',payload,opt);
      if(result.status===201){
        created.add(1);
        const replay=http.post(base+'/api/orders',payload,opt);
        bad=bad||replay.status!==200||replay.json('id')!==result.json('id');
      }else if(result.status===409 && ['STOCK_CHANGED','SLOT_FULL'].includes(result.json('error.code')))conflicts.add(1);
      else bad=true;
    }else bad=true;
  }
  failed.add(bad);sleep(15+Math.random()*10);
}
