import 'dotenv/config';
import { z } from 'zod';
const flag = z.enum(['true', 'false']).transform(value => value === 'true');
export const config = z.object({
  NODE_ENV: z.enum(['development','test','production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().optional(), MONGODB_USERNAME: z.string().optional(), MONGODB_PASSWORD: z.string().optional(),
  MONGODB_DNS_SERVERS: z.string().default(''),
  MONGO_POOL_SIZE: z.coerce.number().int().min(1).max(200).default(40),
  SESSION_SECRET: z.string().optional(), CANTEEN_TIMEZONE: z.string().default('Asia/Kolkata'),
  ALLOW_ROLE_PREVIEW: flag.optional(), REQUIRE_DATABASE: flag.default(false), TRUST_PROXY: flag.default(false),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
}).parse(process.env);
export const isProduction = config.NODE_ENV === 'production';
export const previewEnabled = !isProduction && (config.ALLOW_ROLE_PREVIEW ?? true);
export function assertProductionConfig() {
  if (isProduction && (!config.MONGODB_URI || (config.SESSION_SECRET?.length ?? 0) < 32 || config.ALLOW_ROLE_PREVIEW))
    throw Error('Production requires MongoDB, a session secret of 32+ characters and role preview disabled.');
}
