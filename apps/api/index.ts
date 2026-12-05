import mongoose from 'mongoose';
import { connectDatabase } from './db/connection.js';
import { MenuItemModel, OrderModel, SlotModel } from './db/models.js';
import { Account } from './features/session/accounts.js';
import { createStore } from './db/store.js';
import { createApp } from './app.js';
import { assertProductionConfig, config, isProduction } from './config/env.js';

assertProductionConfig();
const database = await connectDatabase();
if ((isProduction || config.REQUIRE_DATABASE || config.MONGODB_URI) && database.mode !== 'mongodb') throw new Error(`Production requires MongoDB: ${database.reason}`);
if (database.mode === 'mongodb') {
  const topology = await mongoose.connection.db!.admin().command({hello:1});
  if (!topology.setName && topology.msg !== 'isdbgrid') throw Error('Checkout requires a replica set or sharded MongoDB cluster.');
  await Promise.all([MenuItemModel.init(), SlotModel.init(), OrderModel.init(), Account.init()]);
  const indexes = await OrderModel.collection.indexes();
  if (indexes.some(i => ['slot.id_1','student_1_checkoutKey_1'].includes(i.name ?? ''))) throw Error('Run npm run migrate:indexes to replace legacy order indexes before starting.');
}
const store = createStore(database.mode);
const app = createApp(database, store);
const server = app.listen(config.PORT, () => console.log(`Campus Food API listening on http://localhost:${config.PORT} (${database.mode} mode)`));

const shutdown = async (signal: string) => { console.log(`[server] ${signal} received; shutting down`); server.close(async () => { await mongoose.disconnect(); process.exit(0); }); setTimeout(() => process.exit(1), 10000).unref(); };
process.once('SIGTERM', () => void shutdown('SIGTERM'));
process.once('SIGINT', () => void shutdown('SIGINT'));
