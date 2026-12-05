import {describe,it,expect} from 'vitest';
import request from 'supertest';
import {createStore} from './db/store.js';
import {createApp} from './app.js';

describe('Separate portal sessions',()=>{
  it('keeps identities independent in one browser across sign-in and sign-out',async()=>{
    const app=createApp({mode:'memory',reason:'test'},createStore('memory'));
    const browser=request.agent(app);
    for(const role of ['student','kitchen','admin']){
      await browser.post('/api/session/login').set('X-Campus-Portal',role)
        .send({email:role+'@campus.test',role}).expect(201);
    }
    for(const role of ['student','kitchen','admin']){
      const session=await browser.get('/api/session').set('X-Campus-Portal',role).expect(200);
      expect(session.body.user.role).toBe(role);
    }
    await browser.get('/api/admin/overview').set('X-Campus-Portal','student').expect(403);
    await browser.get('/api/kitchen/orders').set('X-Campus-Portal','admin').expect(403);
    await browser.post('/api/admin/menu/coffee/stock').set('X-Campus-Portal','admin').send({remaining:5}).expect(200);
    await browser.post('/api/session/logout').set('X-Campus-Portal','kitchen').expect(204);
    await browser.get('/api/kitchen/orders').set('X-Campus-Portal','kitchen').expect(401);
    await browser.get('/api/orders/mine').set('X-Campus-Portal','student').expect(200);
    expect((await browser.get('/api/menu')).body.menu.find((item:{id:string})=>item.id==='coffee').remaining).toBe(5);
  });
  it('rejects a login through the wrong portal',async()=>{
    const app=createApp({mode:'memory',reason:'test'},createStore('memory'));
    await request(app).post('/api/session/login').set('X-Campus-Portal','admin')
      .send({email:'user@campus.test',role:'student'}).expect(403);
  });
});
