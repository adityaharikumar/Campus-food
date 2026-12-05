import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import rateLimit, {ipKeyGenerator} from 'express-rate-limit';
import session from 'express-session';
import type { DatabaseConnection } from './db/connection.js';
import type { Store } from './db/store.js';
import path from 'node:path';
import fs from 'node:fs';
import { config } from './config/env.js';
import { healthRoutes } from './features/health/routes.js';
import { sessionOptions, sessionRoutes } from './features/session/routes.js';
import { catalogRoutes } from './features/catalog/routes.js';
import { orderRoutes } from './features/orders/routes.js';
import { kitchenRoutes } from './features/kitchen/routes.js';
import { adminRoutes } from './features/admin/routes.js';

export function createApp(database: DatabaseConnection, store: Store) {
  const app = express();
  app.disable('x-powered-by');
  if (config.TRUST_PROXY) app.set('trust proxy', 1);
  app.use(helmet());
  app.use((req, res, next) => { const requestId = crypto.randomUUID(); res.setHeader('X-Request-Id', requestId); next(); });
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', healthRoutes(database));
  const opts=sessionOptions(database.mode);
  const sessions = {student:session({...opts,name:'campus.customer'}),kitchen:session({...opts,name:'campus.kitchen'}),admin:session({...opts,name:'campus.admin'}),legacy:session(opts)};
  app.use('/api',(req,res,next)=>{
    const role=req.get('X-Campus-Portal');
    (role==='student'||role==='admin'||role==='kitchen'?sessions[role]:sessions.legacy)(req,res,next);
  });
  app.use('/api',rateLimit({windowMs:60000,limit:config.RATE_LIMIT_MAX,standardHeaders:'draft-7',legacyHeaders:false,
    skip:req=>req.method==='GET', keyGenerator:req=>req.session.user?.id ?? ipKeyGenerator(req.ip ?? '127.0.0.1')}));
  app.use('/api', (_req,res,next)=>{res.setHeader('Cache-Control','no-store');next();});
  app.use('/api', sessionRoutes(database.mode));
  app.use('/api', catalogRoutes(store));
  app.use('/api', orderRoutes(store));
  app.use('/api', kitchenRoutes(store));
  app.use('/api', adminRoutes(store));
  app.use('/api', (_req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } }));
  const frontendPath = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(frontendPath)) { app.use(express.static(frontendPath, { index: 'index.html' })); app.use((req, res, next) => { if (req.method === 'GET' && !req.path.startsWith('/api')) return res.sendFile(path.join(frontendPath, 'index.html')); next(); }); }
  const errorHandler: ErrorRequestHandler = (error, req, res, _next) => { const requestId = res.getHeader('X-Request-Id'); if (error.status === 400 || error.status === 413) { res.status(error.status).json({error:{code:'INVALID_REQUEST',message:'Invalid request body.',requestId}}); return; }
    console.error(`[api] request=${requestId} method=${req.method} path=${req.path} error=${error instanceof Error ? error.name : 'unknown'}`); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.', requestId } }); };
  app.use(errorHandler);
  return app;
}
