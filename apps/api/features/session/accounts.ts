import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
const derive = promisify(scrypt);
export const Account = mongoose.model('Account', new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['student', 'kitchen', 'admin'], required: true },
  canteenId: String, salt: {type:String, required:true}, hash: {type:String, required:true},
}));
export async function passwordFields(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = (await derive(password, salt, 64) as Buffer).toString('hex');
  return { salt, hash };
}
export async function authenticate(email: string, password: string) {
  const account = await Account.findOne({email}).lean();
  const actual = await derive(password, account?.salt ?? 'missing-account', 64) as Buffer;
  if (!account || !timingSafeEqual(actual, Buffer.from(account.hash, 'hex'))) return null;
  return {id: account._id.toString(), name: account.name, role: account.role, canteenId: account.canteenId ?? undefined};
}
