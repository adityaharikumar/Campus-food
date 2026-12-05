import {describe,it,expect} from 'vitest';
import request from 'supertest';
import {createStore} from './db/store.js';
import {createApp} from './app.js';
const make=()=>createApp({mode:'memory',reason:'test'},createStore('memory'));
const login=async(app:ReturnType<typeof make>,email:string,role='student')=>{
  const agent=request.agent(app);
  expect((await agent.post('/api/session/login').send({email,role})).status).toBe(201);
  return agent;
};
const cart={slotId:'slot-1240',items:[{id:'coffee',quantity:1}]};
type Client=Awaited<ReturnType<typeof login>>;
const checkout=(client:Client,key:string,body=cart)=>client.post('/api/orders').set('Idempotency-Key',key).send(body);
describe('Reservation boundaries',()=>{
  it('requires a session and separates orders by account, including cancellation and checkout keys',async()=>{
    const app=make(),anon=request(app);
    expect((await anon.get('/api/orders/mine')).status).toBe(401);
    const a=await login(app,'a@campus.test'),b=await login(app,'b@campus.test');
    const [first,second]=await Promise.all([checkout(a,'same'),checkout(b,'same')]);
    expect([first.status,second.status]).toEqual([201,201]);
    expect(second.body.id).not.toBe(first.body.id);
    expect((await b.get('/api/orders/mine')).body.orders.map((o:{id:string})=>o.id)).toEqual([second.body.id]);
    expect((await b.post('/api/orders/'+first.body.id+'/cancel')).status).toBe(404);
    expect((await a.post('/api/orders/'+first.body.id+'/cancel')).status).toBe(200);
    expect((await a.post('/api/orders/'+first.body.id+'/cancel')).status).toBe(409);
  });
  it('keeps counters unchanged after invalid cart lines and rejects duplicate items',async()=>{
    const app=make(),a=await login(app,'a@campus.test');
    const before=(await a.get('/api/menu')).body;
    expect((await checkout(a,'unknown',{...cart,items:[...cart.items,{id:'missing',quantity:1}]})).status).toBe(409);
    expect((await checkout(a,'dup',{...cart,items:[...cart.items,...cart.items]})).status).toBe(400);
    expect((await a.get('/api/menu')).body).toEqual(before);
  });
  it('reserves the last serving once under concurrent demand',async()=>{
    const app=make(),admin=await login(app,'admin@campus.test','admin'),a=await login(app,'a@campus.test');
    await admin.post('/api/admin/menu/coffee/stock').send({remaining:1}).expect(200);
    const before=(await a.get('/api/menu')).body.slots.find((s:{id:string})=>s.id===cart.slotId).reserved;
    const result=await Promise.all(Array.from({length:20},(_,i)=>checkout(a,String(i))));
    expect(result.filter(r=>r.status===201)).toHaveLength(1);
    expect(result.filter(r=>r.status===409)).toHaveLength(19);
    const menu=(await a.get('/api/menu')).body;
    expect(menu.menu.find((i:{id:string})=>i.id==='coffee').remaining).toBe(0);
    expect(menu.slots.find((s:{id:string})=>s.id===cart.slotId).reserved).toBe(before+1);
  });
  it('exposes the code to the owner and verifies one paid pickup',async()=>{
    const app=make(),a=await login(app,'a@campus.test'),k=await login(app,'k@campus.test','kitchen');
    const order=(await checkout(a,'pickup')).body;
    const url='/api/kitchen/orders/'+order.id+'/status';
    const queued=(await k.get('/api/kitchen/orders')).body.orders.find((o:{id:string})=>o.id===order.id);
    expect(queued.pickupCode).toBe('');
    for(const action of ['start','ready']) await k.post(url).send({action}).expect(200);
    await k.post(url).send({action:'collect',paid:true,pickupCode:'wrong'}).expect(409);
    await k.post(url).send({action:'collect',paid:false,pickupCode:order.pickupCode}).expect(400);
    await k.post(url).send({action:'collect',paid:true,pickupCode:order.pickupCode}).expect(200);
    await k.post(url).send({action:'collect',paid:true,pickupCode:order.pickupCode}).expect(409);
  });
  it('tracks pay-later dues and accepts one partial counter receipt',async()=>{
    const app=make(),student=await login(app,'dues@campus.test'),kitchen=await login(app,'cashier@campus.test','kitchen');
    const order=(await checkout(student,'dues')).body;
    expect(order.balancePaise).toBe(order.totalPaise);
    expect((await student.get('/api/me/dues')).body.orders[0].id).toBe(order.id);
    const receipt=await kitchen.post('/api/staff/receipts').send({orderId:order.id,amountPaise:1000,reference:'R-1001'});
    expect(receipt.status).toBe(201);
    expect(receipt.body.order.balancePaise).toBe(order.totalPaise-1000);
    expect((await student.get('/api/me/dues')).body.orders[0].paymentStatus).toBe('partially_paid');
  });
  it('rejects a stale kitchen transition version',async()=>{
    const app=make(),student=await login(app,'version@campus.test'),kitchen=await login(app,'chef@campus.test','kitchen');
    const order=(await checkout(student,'version')).body;
    await kitchen.post('/api/kitchen/orders/'+order.id+'/status').send({action:'start',expectedVersion:0}).expect(200);
    await kitchen.post('/api/kitchen/orders/'+order.id+'/status').send({action:'ready',expectedVersion:0}).expect(409);
  });
  it('supports order detail, cancellation help, issue reporting and one-time payment links',async()=>{
    const app=make(),student=await login(app,'recovery@campus.test');
    const order=(await checkout(student,'recovery')).body;
    expect((await student.get('/api/orders/'+order.id)).body.id).toBe(order.id);
    await student.post('/api/orders/'+order.id+'/cancellation-requests').send({reason:'My class schedule changed.'}).expect(201);
    await student.post('/api/orders/'+order.id+'/issues').send({kind:'delay',message:'The ready estimate has passed.'}).expect(201);
    const link=await student.post('/api/orders/'+order.id+'/payment-links').expect(201);
    expect(link.body.url).toContain('/pay/');
    await request(app).post('/api/payments/webhook').send({token:link.body.id,providerReference:'provider-1'}).expect(200);
    expect((await student.get('/api/me/dues')).body.orders).toHaveLength(0);
    await request(app).post('/api/payments/webhook').send({token:link.body.id,providerReference:'provider-1'}).expect(409);
  });
  it('lets an assigned admin pause a slot and close out the canteen',async()=>{
    const app=make(),student=await login(app,'paused@campus.test'),admin=await login(app,'ops@campus.test','admin');
    await admin.post('/api/admin/slots/slot-1240/pause').send({reason:'Kitchen delay'}).expect(200);
    await checkout(student,'paused',{...cart}).then(result=>expect(result.status).toBe(409));
    const closeout=await admin.get('/api/admin/closeout').expect(200);
    expect(closeout.body).toHaveProperty('outstanding');
  });
  it('requires every line item to be packed before a multi-item ticket is ready',async()=>{
    const app=make(),student=await login(app,'packing@campus.test'),kitchen=await login(app,'packing-chef@campus.test','kitchen');
    const order=(await checkout(student,'packing',{slotId:'slot-1200',items:[{id:'coffee',quantity:1},{id:'dosa',quantity:1}]})).body;
    await kitchen.post('/api/kitchen/orders/'+order.id+'/status').send({action:'start',expectedVersion:0}).expect(200);
    await kitchen.post('/api/kitchen/orders/'+order.id+'/status').send({action:'ready',expectedVersion:1,packedItemIds:['coffee']}).expect(409);
    await kitchen.post('/api/kitchen/orders/'+order.id+'/status').send({action:'ready',expectedVersion:1,packedItemIds:['coffee','dosa']}).expect(200);
  });
});
