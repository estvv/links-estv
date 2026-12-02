import crypto from 'node:crypto';

const HMAC_SECRET = process.env.HMAC_SECRET || crypto.randomBytes(32).toString('hex');

if (!process.env.HMAC_SECRET && process.env.NODE_ENV !== 'test') {
  console.warn('HMAC_SECRET not set - using ephemeral key. Set HMAC_SECRET env var for production.');
}

export function signToken(data: string): string {
  return crypto.createHmac('sha256', HMAC_SECRET).update(data).digest('hex');
}

export function verifyToken(data: string, token: string): boolean {
  const expected = signToken(data);
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export function generateHmacCookieValue(slug: string): string {
  return `${slug}:${signToken(slug)}`;
}

export function verifyHmacCookieValue(cookieValue: string): boolean {
  const separatorIndex = cookieValue.indexOf(':');
  if (separatorIndex === -1) return false;

  const slug = cookieValue.substring(0, separatorIndex);
  const signature = cookieValue.substring(separatorIndex + 1);

  return verifyToken(slug, signature);
}
