import mongoose from 'mongoose';
import { z } from 'zod';
import { Account, passwordFields } from '../apps/api/features/session/accounts.js';
import { connectDatabase } from '../apps/api/db/connection.js';
const [email,role,name]=process.argv.slice(2);
const input=z.object({email:z.string().email().max(254),role:z.enum(['student','kitchen','admin']),name:z.string().min(1).max(100),password:z.string().min(12).max(256)}).parse({email,role,name,password:process.env.ACCOUNT_PASSWORD});
try {
  if((await connectDatabase()).mode!=='mongodb') throw Error('A persistent database is required.');
  await Account.init();
  await Account.create({email:input.email.toLowerCase(),role:input.role,name,canteenId:role==='student'?undefined:'main-canteen',...await passwordFields(input.password)});
  console.log('Account created.');
} finally { await mongoose.disconnect(); }
