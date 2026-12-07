import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
const options = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const randomToken = () => randomBytes(32).toString('base64url');
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64, options)).toString('hex')}`;
}
export async function verifyPassword(password, encoded) {
  const [salt, hash] = encoded.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await derive(password, salt, 64, options);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export class HttpError extends Error { constructor(status, message, code = 'REQUEST_FAILED') { super(message); this.status = status; this.code = code; } }
export function validateText(value, field, min, max) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max || /[\x00-\x08\x0b-\x1f\x7f]/.test(value))
    throw new HttpError(400, `${field} must contain ${min}–${max} characters.`, 'VALIDATION');
  return value.trim();
}
export function normalizeEmail(value) {
  const email = validateText(value, 'Email', 5, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.', 'VALIDATION');
  return email;
}
export function validatePassword(value) {
  if(typeof value !== 'string' || value.length < 12 || value.length > 128) throw new HttpError(400, 'Password must contain 12–128 characters.', 'VALIDATION');
  return value;
}
export function onlyFields(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(k => !fields.includes(k)))
    throw new HttpError(400, 'The request contains unsupported fields.', 'VALIDATION');
}
export function rateLimit(db, key, limit, windowMs = 60000) {
  const now = Date.now(); const hashed = digest(key);
  db.prepare('DELETE FROM rate_limits WHERE reset_at < ?').run(now);
  const row = db.prepare('SELECT * FROM rate_limits WHERE key=?').get(hashed);
  if (row && row.attempts >= limit) throw new HttpError(429, 'Too many attempts. Please wait one minute and try again.', 'RATE_LIMIT');
  db.prepare('INSERT INTO rate_limits(key,attempts,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1').run(hashed, now+windowMs);
}
