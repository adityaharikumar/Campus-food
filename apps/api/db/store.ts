import { MongoStore } from './mongo-store.js';
import { MemoryStore } from './memory-store.js';
import type { DatabaseMode } from './connection.js';
import type { Store } from './domain.js';
export type { Store } from './domain.js';
export const createStore=(mode:DatabaseMode):Store=>mode==='mongodb'?new MongoStore():new MemoryStore();
