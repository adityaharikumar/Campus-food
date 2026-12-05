import mongoose from 'mongoose';
import dns from 'node:dns';
import 'dotenv/config';
import { config } from '../config/env.js';

export type DatabaseMode = 'mongodb' | 'memory';
export type DatabaseConnection = { mode: DatabaseMode; reason: string };

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export function getMongoUri() {
  const rawUri = config.MONGODB_URI?.trim().replace(/^(['"])(.*)\1$/, '$2');
  return rawUri?.replace('<db_username>', config.MONGODB_USERNAME ? encodeURIComponent(config.MONGODB_USERNAME.trim().replace(/^(['"])(.*)\1$/, '$2')) : '<db_username>').replace('<db_password>', config.MONGODB_PASSWORD ? encodeURIComponent(config.MONGODB_PASSWORD.trim().replace(/^(['"])(.*)\1$/, '$2')) : '<db_password>');
}

export async function connectDatabase(): Promise<DatabaseConnection> {
  const uri = getMongoUri();
  if (!uri || uri.includes('<db_username>') || uri.includes('<db_password>')) return { mode: 'memory', reason: 'MONGODB_URI or database credentials are not configured' };
  try {
    dns.setDefaultResultOrder('ipv4first');
    if (config.MONGODB_DNS_SERVERS) dns.setServers(config.MONGODB_DNS_SERVERS.split(',').map((server) => server.trim()).filter(Boolean));
  } catch { console.warn('[database] custom DNS resolver configuration was rejected; using the system resolver'); }
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 10000, waitQueueTimeoutMS: 3000, maxPoolSize: config.MONGO_POOL_SIZE, family: 4, retryWrites: true });
      return { mode: 'mongodb', reason: 'MongoDB connection established' };
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      const dnsFailure = /querySrv|ENOTFOUND|EAI_AGAIN|DNS/i.test(message);
      const networkFailure = /ECONNREFUSED|ETIMEDOUT|ECONNRESET/i.test(message);
      const category = dnsFailure ? 'DNS/server discovery' : networkFailure ? 'network/Atlas access' : 'authentication or driver handshake';
      console.warn(`[database] attempt ${attempt}/3 failed during ${category}; retrying without printing credentials`);
      if (attempt < 3) await wait(attempt * 1000);
    }
  }
  return { mode: 'memory', reason: 'MongoDB unavailable after DNS, network, or authentication retries' };
}
