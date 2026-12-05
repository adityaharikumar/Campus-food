import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { createStore } from './db/store.js';

const database = { mode: 'memory' as const, reason: 'test' };

describe('Campus Food API', () => {
  it('reports health and supports session login', async () => {
    const app = createApp(database, createStore('memory'));
    const agent = request.agent(app);
    expect((await agent.get('/api/health')).body.status).toBe('ok');
    const login = await agent.post('/api/session/login').send({ email: 'student@campus.edu.in', role: 'student' });
    expect(login.status).toBe(201);
    expect((await agent.get('/api/session')).body.user.role).toBe('student');
  });

  it('replays the same checkout key and rejects a changed payload', async () => {
    const app = createApp(database, createStore('memory'));
    const agent = request.agent(app);
    await agent.post('/api/session/login').send({ email: 'student@campus.edu.in', role: 'student' });
    const payload = { slotId: 'slot-1240', items: [{ id: 'coffee', quantity: 1 }] };
    const first = await agent.post('/api/orders').set('Idempotency-Key', 'test-replay-key').send(payload);
    const replay = await agent.post('/api/orders').set('Idempotency-Key', 'test-replay-key').send(payload);
    const changed = await agent.post('/api/orders').set('Idempotency-Key', 'test-replay-key').send({ slotId: 'slot-1240', items: [{ id: 'dosa', quantity: 1 }] });
    expect(first.status).toBe(201);
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(first.body.id);
    expect(changed.status).toBe(409);
    expect(changed.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('does not allow a student session to read the admin workspace', async () => {
    const app = createApp(database, createStore('memory'));
    const agent = request.agent(app);
    await agent.post('/api/session/login').send({ email: 'student@campus.edu.in', role: 'student' });
    expect((await agent.get('/api/admin/overview')).status).toBe(403);
  });
});
