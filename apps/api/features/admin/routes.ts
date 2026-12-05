import { Router } from 'express';
import { z } from 'zod';
import type { Store } from '../../db/store.js';
import { requireAssignedCanteen, requireRoles } from '../session/auth.js';

export const adminRoutes = (store: Store) => { const router = Router(); router.get('/admin/overview', requireRoles('admin'), requireAssignedCanteen, async (_req, res) => res.json({ menu: await store.menu(), slots: await store.slots() })); router.post('/admin/menu/:id/stock', requireRoles('admin'), requireAssignedCanteen, async (req, res) => { const parsed = z.object({ remaining: z.number().int().nonnegative() }).safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Enter a non-negative stock amount.' } }); const item = await store.stock(String(req.params.id), parsed.data.remaining); if (!item) return res.status(404).json({ error: { code: 'ITEM_NOT_FOUND', message: 'Menu item not found.' } }); return res.json(item); }); return router; };
