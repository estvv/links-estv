import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { generateHmacCookieValue, verifyHmacCookieValue } from '../crypto.js';
import type { DB, LinkRow, PortalRow } from '../db.js';
import { clientIp, cookieOptions, fail, internalError } from './http.js';

const ACCESS_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;
const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 15 * 60 * 1000;

const slugSchema = z.object({ slug: z.string().regex(/^[a-zA-Z0-9_-]{3,20}$/, 'Invalid slug format') });
const pinSchema = z.object({ pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4-8 digits') });

// What the client of a portal sees: the links, after the PIN if there is one.
export function publicRoutes(db: DB) {
  const router = Router();
  const failedAttempts = new Map<string, { count: number; lastAttempt: number }>();
  const findBySlug = db.prepare('SELECT * FROM portals WHERE slug = ?');

  function lockedOut(key: string): boolean {
    const attempts = failedAttempts.get(key);
    if (!attempts || attempts.count < MAX_PIN_ATTEMPTS) return false;
    if (Date.now() - attempts.lastAttempt < PIN_LOCKOUT_MS) return true;
    failedAttempts.delete(key);
    return false;
  }

  router.get('/:slug', (req, res) => {
    try {
      const { slug } = req.params;
      if (!slugSchema.safeParse({ slug }).success) return fail(res, 404, 'not_found', 'Portal not found');
      const portal = findBySlug.get(slug) as PortalRow | undefined;
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');

      if (portal.pin_hash) {
        const cookie = req.cookies?.[`portal_access_${slug}`];
        if (typeof cookie !== 'string' || !verifyHmacCookieValue(cookie)) {
          return void res.json({ data: { requiresPin: true, accentColor: portal.accent_color } });
        }
      }

      const links = db.prepare('SELECT * FROM portal_links WHERE portal_id = ? ORDER BY position ASC').all(portal.id) as LinkRow[];
      res.json({
        data: {
          id: portal.id,
          projectName: portal.project_name,
          accentColor: portal.accent_color,
          links: links.map((l) => ({ id: l.id, label: l.label, url: l.url, icon: l.icon, position: l.position })),
        },
      });
    } catch (err) {
      internalError(res, err, 'getting public portal');
    }
  });

  router.post('/:slug/verify', async (req, res) => {
    try {
      const { slug } = req.params;
      if (!slugSchema.safeParse({ slug }).success) return fail(res, 404, 'not_found', 'Portal not found');
      const parsed = pinSchema.safeParse(req.body);
      if (!parsed.success) return void res.json({ data: { valid: false, error: 'PIN must be 4-8 digits' } });

      const key = `${clientIp(req)}:${slug}`;
      if (lockedOut(key)) return void res.json({ data: { valid: false, error: 'Too many failed attempts. Please try again in 15 minutes.' } });

      const portal = findBySlug.get(slug) as PortalRow | undefined;
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      if (!portal.pin_hash) return void res.json({ data: { valid: true } });

      if (await bcrypt.compare(parsed.data.pin, portal.pin_hash)) {
        failedAttempts.delete(key);
        res.cookie(`portal_access_${slug}`, generateHmacCookieValue(slug), cookieOptions(ACCESS_COOKIE_MAX_AGE));
        return void res.json({ data: { valid: true } });
      }

      const attempts = failedAttempts.get(key) ?? { count: 0, lastAttempt: 0 };
      attempts.count++;
      attempts.lastAttempt = Date.now();
      failedAttempts.set(key, attempts);
      const remaining = MAX_PIN_ATTEMPTS - attempts.count;
      res.json({
        data: {
          valid: false,
          error: remaining > 0
            ? `Incorrect PIN. ${remaining} attempts remaining.`
            : 'Too many failed attempts. Please try again in 15 minutes.',
        },
      });
    } catch (err) {
      internalError(res, err, 'verifying PIN');
    }
  });

  return router;
}
