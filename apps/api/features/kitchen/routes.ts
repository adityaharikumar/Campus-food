import {publicOrder} from '../../db/domain.js';
import { Router } from 'express';
import { z } from 'zod';
import type { Store } from '../../db/store.js';
import { requireAssignedCanteen, requireRoles } from '../session/auth.js';

const actionSchema = z.object({ action: z.enum(['start', 'ready', 'collect']), pickupCode:z.string().trim().max(16).optional(), paid:z.boolean().optional() });
const statusMap = { start: 'preparing', ready: 'ready', collect: 'collected' } as const;
export const kitchenRoutes = (store: Store) => { const router = Router(); router.get('/kitchen/orders', requireRoles('kitchen'), requireAssignedCanteen, async (_req, res) => res.json({ orders: (await store.kitchen()).map(o=>publicOrder(o,true)) })); router.post('/kitchen/orders/:id/status', requireRoles('kitchen'), requireAssignedCanteen, async (req, res) => { const parsed = actionSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: { code: 'INVALID_ACTION', message: 'Refresh the kitchen queue and try again.' } }); if(parsed.data.action==="collect" && (!parsed.data.pickupCode || !parsed.data.paid)) return res.status(400).json({error:{message:"Enter the pickup code and confirm counter payment."}}); const result = await store.transition(String(req.params.id), statusMap[parsed.data.action], parsed.data.pickupCode?.toUpperCase()); if ('code' in result) return res.status(409).json({ error: result }); return res.json(publicOrder(result,true)); }); return router; };
