import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { iso, toLink, type DB, type LinkRow, type PortalRow } from '../db.js';
import { generateSlug } from '../slug.js';
import { clientIp, cookieOptions, fail, internalError } from './http.js';

const ADMIN_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;
const MAX_PORTALS_PER_HOUR = 10;
const MAX_LINKS_PER_PROJECT = 50;

const idSchema = z.object({ id: z.string().uuid('Invalid project ID') });
const linkIdSchema = z.object({ id: z.string().uuid('Invalid project ID'), linkId: z.string().uuid('Invalid link ID') });

const createPortalSchema = z.object({
  projectName: z.string().min(1).max(100),
  pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4-8 digits'),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
});

const updatePortalSchema = z.object({
  projectName: z.string().min(1).max(100).optional(),
  pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4-8 digits').optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
});

const httpUrl = z.string().url('Invalid URL').max(2000).refine(
  (url) => url.startsWith('http://') || url.startsWith('https://'),
  { message: 'Only HTTP(S) URLs are allowed' },
);
const linkCreateSchema = z.object({ label: z.string().min(1).max(100), url: httpUrl, icon: z.string().max(50).optional() });
const linkUpdateSchema = z.object({ label: z.string().min(1).max(100).optional(), url: httpUrl.optional(), icon: z.string().max(50).optional() });

const slugSchema = z.object({
  slug: z.string()
    .min(3, 'Slug must be at least 3 characters')
    .max(50, 'Slug must be at most 50 characters')
    .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
});

const messages = (error: z.ZodError) => error.errors.map((e) => e.message).join('; ');

export function portalRoutes(db: DB) {
  const router = Router();
  const creations = new Map<string, { count: number; firstAttempt: number }>();

  const findById = db.prepare('SELECT * FROM portals WHERE id = ?');
  const findBySlug = db.prepare('SELECT * FROM portals WHERE slug = ?');
  const linksOf = db.prepare('SELECT * FROM portal_links WHERE portal_id = ? ORDER BY position ASC');

  const formatPortal = (p: PortalRow) => ({
    id: p.id,
    slug: p.slug,
    projectName: p.project_name,
    pinHash: !!p.pin_hash,
    accentColor: p.accent_color,
    links: (linksOf.all(p.id) as LinkRow[]).map(toLink),
    createdAt: iso(p.created_at),
  });

  // The header X-Admin-Token, or the cookie set when the portal was created.
  const adminToken = (req: Request, id: string): string | null =>
    req.get('x-admin-token') || req.cookies?.[`admin_token_${id}`] || null;

  async function verifyAdmin(req: Request, id: string): Promise<PortalRow | null> {
    const token = adminToken(req, id);
    if (!token) return null;
    const portal = findById.get(id) as PortalRow | undefined;
    if (!portal) return null;
    return (await bcrypt.compare(token, portal.admin_token)) ? portal : null;
  }

  function freshSlug(): string | null {
    let slug = generateSlug();
    for (let attempts = 0; attempts < 10; attempts++) {
      if (!findBySlug.get(slug)) return slug;
      slug = generateSlug();
    }
    return null;
  }

  function rateLimited(ip: string): boolean {
    const record = creations.get(ip);
    if (!record) return false;
    if (Date.now() - record.firstAttempt > 60 * 60 * 1000) {
      creations.delete(ip);
      return false;
    }
    return record.count >= MAX_PORTALS_PER_HOUR;
  }

  router.post('/', async (req, res) => {
    try {
      const ip = clientIp(req);
      if (rateLimited(ip)) return fail(res, 429, 'rate_limited', 'Too many projects created. Please try again later.');

      const parsed = createPortalSchema.safeParse(req.body);
      if (!parsed.success) return fail(res, 400, 'validation_error', messages(parsed.error));
      const { projectName, pin, accentColor } = parsed.data;

      const slug = freshSlug();
      if (!slug) return fail(res, 400, 'creation_failed', 'Failed to generate unique slug');

      const token = crypto.randomBytes(32).toString('base64url');
      const now = Date.now();
      const portal: PortalRow = {
        id: crypto.randomUUID(),
        slug,
        admin_token: await bcrypt.hash(token, 12),
        project_name: projectName.trim(),
        pin_hash: await bcrypt.hash(pin, 10),
        accent_color: accentColor || '#374151',
        created_at: now,
        updated_at: now,
      };
      db.prepare(`INSERT INTO portals (id, slug, admin_token, project_name, pin_hash, accent_color, created_at, updated_at)
        VALUES (@id, @slug, @admin_token, @project_name, @pin_hash, @accent_color, @created_at, @updated_at)`).run(portal);

      const record = creations.get(ip);
      if (record) record.count++;
      else creations.set(ip, { count: 1, firstAttempt: Date.now() });

      res.cookie(`admin_token_${portal.id}`, token, cookieOptions(ADMIN_COOKIE_MAX_AGE));
      res.status(201).json({
        data: {
          id: portal.id,
          slug: portal.slug,
          adminToken: token,
          projectName: portal.project_name,
          accentColor: portal.accent_color,
          createdAt: iso(now),
        },
      });
    } catch (err) {
      internalError(res, err, 'creating portal');
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      res.json({ data: formatPortal(portal) });
    } catch (err) {
      internalError(res, err, 'getting portal');
    }
  });

  router.patch('/:id', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const parsed = updatePortalSchema.safeParse(req.body);
      if (!parsed.success) return fail(res, 400, 'validation_error', messages(parsed.error));
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');

      const { projectName, accentColor, pin } = parsed.data;
      db.prepare(`UPDATE portals SET project_name = ?, accent_color = ?, pin_hash = ?, updated_at = ? WHERE id = ?`).run(
        projectName ? projectName.trim() : portal.project_name,
        accentColor || portal.accent_color,
        pin ? await bcrypt.hash(pin, 10) : portal.pin_hash,
        Date.now(),
        portal.id,
      );
      res.json({ data: formatPortal(findById.get(portal.id) as PortalRow) });
    } catch (err) {
      internalError(res, err, 'updating portal');
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      db.prepare('DELETE FROM portals WHERE id = ?').run(portal.id);
      res.cookie(`admin_token_${portal.id}`, '', { maxAge: 0, path: '/' });
      res.json({ data: { message: 'Portal deleted' } });
    } catch (err) {
      internalError(res, err, 'deleting portal');
    }
  });

  router.post('/:id/regenerate-slug', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      const slug = freshSlug();
      if (!slug) return fail(res, 500, 'internal_error', 'Failed to generate unique slug');
      db.prepare('UPDATE portals SET slug = ?, updated_at = ? WHERE id = ?').run(slug, Date.now(), portal.id);
      res.json({ data: { slug } });
    } catch (err) {
      internalError(res, err, 'regenerating slug');
    }
  });

  router.post('/:id/update-slug', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const parsed = slugSchema.safeParse(req.body);
      if (!parsed.success) return fail(res, 400, 'validation_error', messages(parsed.error));
      if (!adminToken(req, req.params.id)) return fail(res, 401, 'unauthorized', 'Unauthorized');
      if (!findById.get(req.params.id)) return fail(res, 404, 'not_found', 'Portal not found');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 401, 'unauthorized', 'Unauthorized');

      const existing = findBySlug.get(parsed.data.slug) as PortalRow | undefined;
      if (existing && existing.id !== portal.id) return fail(res, 400, 'validation_error', 'This slug is already taken');
      db.prepare('UPDATE portals SET slug = ?, updated_at = ? WHERE id = ?').run(parsed.data.slug, Date.now(), portal.id);
      res.json({ data: { slug: parsed.data.slug } });
    } catch (err) {
      internalError(res, err, 'updating slug');
    }
  });

  router.post('/:id/regenerate-admin', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      const token = crypto.randomBytes(32).toString('base64url');
      db.prepare('UPDATE portals SET admin_token = ?, updated_at = ? WHERE id = ?').run(await bcrypt.hash(token, 12), Date.now(), portal.id);
      res.cookie(`admin_token_${portal.id}`, token, cookieOptions(ADMIN_COOKIE_MAX_AGE));
      res.json({ data: { adminToken: token } });
    } catch (err) {
      internalError(res, err, 'regenerating admin token');
    }
  });

  router.post('/:id/links', async (req, res) => {
    try {
      if (!idSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Portal not found');
      const parsed = linkCreateSchema.safeParse(req.body);
      if (!parsed.success) return fail(res, 400, 'validation_error', messages(parsed.error));

      const { n, max } = db.prepare('SELECT COUNT(*) AS n, MAX(position) AS max FROM portal_links WHERE portal_id = ?').get(portal.id) as { n: number; max: number | null };
      if (n >= MAX_LINKS_PER_PROJECT) return fail(res, 400, 'forbidden', `Maximum ${MAX_LINKS_PER_PROJECT} links allowed per project`);

      const now = Date.now();
      const link: LinkRow = {
        id: crypto.randomUUID(),
        portal_id: portal.id,
        label: parsed.data.label.trim(),
        url: parsed.data.url.trim(),
        icon: parsed.data.icon || 'link',
        position: (max ?? -1) + 1,
        created_at: now,
        updated_at: now,
      };
      db.prepare(`INSERT INTO portal_links (id, portal_id, label, url, icon, position, created_at, updated_at)
        VALUES (@id, @portal_id, @label, @url, @icon, @position, @created_at, @updated_at)`).run(link);
      res.status(201).json({ data: toLink(link) });
    } catch (err) {
      internalError(res, err, 'creating link');
    }
  });

  router.patch('/:id/links/:linkId', async (req, res) => {
    try {
      if (!linkIdSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Link or portal not found');
      const parsed = linkUpdateSchema.safeParse(req.body);
      if (!parsed.success) return fail(res, 400, 'validation_error', messages(parsed.error));
      const link = db.prepare('SELECT * FROM portal_links WHERE id = ? AND portal_id = ?').get(req.params.linkId, portal.id) as LinkRow | undefined;
      if (!link) return fail(res, 404, 'not_found', 'Link or portal not found');

      const { label, url, icon } = parsed.data;
      db.prepare('UPDATE portal_links SET label = ?, url = ?, icon = ?, updated_at = ? WHERE id = ?').run(
        label ? label.trim() : link.label, url ? url.trim() : link.url, icon || link.icon, Date.now(), link.id,
      );
      res.json({ data: toLink(db.prepare('SELECT * FROM portal_links WHERE id = ?').get(link.id) as LinkRow) });
    } catch (err) {
      internalError(res, err, 'updating link');
    }
  });

  router.delete('/:id/links/:linkId', async (req, res) => {
    try {
      if (!linkIdSchema.safeParse(req.params).success) return fail(res, 400, 'validation_error', 'Invalid parameters');
      const portal = await verifyAdmin(req, req.params.id);
      if (!portal) return fail(res, 404, 'not_found', 'Link or portal not found');
      const r = db.prepare('DELETE FROM portal_links WHERE id = ? AND portal_id = ?').run(req.params.linkId, portal.id);
      if (!r.changes) return fail(res, 404, 'not_found', 'Link or portal not found');
      res.json({ data: { message: 'Link deleted' } });
    } catch (err) {
      internalError(res, err, 'deleting link');
    }
  });

  return router;
}
