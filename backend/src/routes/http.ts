import type { CookieOptions, Request, Response } from 'express';
import { production } from '../config.js';

export function fail(res: Response, status: number, code: string, message: string) {
  return void res.status(status).json({ error: { code, message } });
}

export const internalError = (res: Response, err: unknown, what: string) => {
  console.error(`Error ${what}:`, err);
  fail(res, 500, 'internal_error', 'An unexpected error occurred');
};

export function cookieOptions(maxAgeSeconds: number): CookieOptions {
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? 'strict' : 'lax',
    maxAge: maxAgeSeconds * 1000,
    path: '/',
  };
}

// Same rule as the Next.js version: the last address of X-Forwarded-For when
// there are several, else the only one; Express gives it once trust proxy is set.
export function clientIp(req: Request): string {
  return req.ip || 'unknown';
}
