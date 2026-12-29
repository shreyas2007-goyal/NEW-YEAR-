import crypto from 'node:crypto';
import { APP_CONFIG, getHashSalt, getSessionSecret } from './config.js';

export function generateOpaqueToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

export function generateSealCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `L27-${code}`;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function hashNormalizedName(name: string, salt = getHashSalt()): string {
  return crypto
    .createHmac('sha256', salt)
    .update(`name:${normalizeName(name)}`, 'utf8')
    .digest('hex');
}

export function hashToken(token: string): string {
  return crypto
    .createHmac('sha256', getHashSalt())
    .update(`tok:${token}`, 'utf8')
    .digest('hex');
}

export function hashPin(pin: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin.trim(), salt, 32).toString('hex');
  return { salt, hash: derived };
}

export function verifyPin(pin: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(pin.trim(), salt, 32);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface AccessPayload {
  letterId: string;
  tokenHash: string;
  role: 'receiver' | 'creator';
  sid?: string;
  exp: number;
}

export function signAccessToken(payload: Omit<AccessPayload, 'exp'>, ttlSec = APP_CONFIG.accessTokenTtlSec): string {
  const full: AccessPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body, 'utf8')
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAccessToken(token: string | undefined | null): AccessPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body, 'utf8')
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AccessPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (typeof parsed.letterId !== 'string' || typeof parsed.tokenHash !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hashIp(ip: string): string {
  return sha256Hex(`${getHashSalt()}:ip:${ip || 'unknown'}`).slice(0, 32);
}
