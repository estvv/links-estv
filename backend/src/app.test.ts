import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { openDatabase, type DB } from './db.js';

let db: DB;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = openDatabase(':memory:');
  app = createApp(db);
});

async function createPortal(body: Record<string, unknown> = { projectName: 'Site client', pin: '1234', accentColor: '#6366f1' }) {
  const res = await request(app).post('/api/portals').send(body);
  return { res, cookie: ([] as string[]).concat(res.headers['set-cookie'] ?? [])[0]?.split(';')[0] ?? '' };
}

describe('portals', () => {
  it('creates a portal with an admin cookie, and validates like before', async () => {
    const { res, cookie } = await createPortal();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ projectName: 'Site client', accentColor: '#6366f1' });
    expect(res.body.data.slug).toMatch(/^[0-9A-Za-z]{8}$/);
    expect(cookie).toMatch(new RegExp(`^admin_token_${res.body.data.id}=`));

    const bad = await request(app).post('/api/portals').send({ projectName: '', pin: '12' });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatchObject({ code: 'validation_error' });
    expect(bad.body.error.message).toContain('PIN must be 4-8 digits');
  });

  it('opens a portal to its admin only (cookie or X-Admin-Token)', async () => {
    const { res, cookie } = await createPortal();
    const { id, adminToken } = res.body.data;
    expect((await request(app).get(`/api/portals/${id}`)).status).toBe(404);
    expect((await request(app).get(`/api/portals/${id}`).set('X-Admin-Token', 'wrong')).status).toBe(404);
    const byHeader = await request(app).get(`/api/portals/${id}`).set('X-Admin-Token', adminToken);
    expect(byHeader.body.data).toMatchObject({ id, pinHash: true, links: [] });
    expect((await request(app).get(`/api/portals/${id}`).set('Cookie', cookie)).status).toBe(200);
    expect((await request(app).get('/api/portals/not-a-uuid')).status).toBe(400);
  });

  it('adds, edits, orders and removes links', async () => {
    const { res, cookie } = await createPortal();
    const { id } = res.body.data;
    const a = await request(app).post(`/api/portals/${id}/links`).set('Cookie', cookie).send({ label: ' Figma ', url: 'https://figma.com' });
    const b = await request(app).post(`/api/portals/${id}/links`).set('Cookie', cookie).send({ label: 'Drive', url: 'https://drive.google.com' });
    expect(a.status).toBe(201);
    expect(a.body.data).toMatchObject({ label: 'Figma', icon: 'link', position: 0, portalId: id });
    expect(b.body.data.position).toBe(1);
    expect((await request(app).post(`/api/portals/${id}/links`).set('Cookie', cookie).send({ label: 'x', url: 'ftp://x.y' })).status).toBe(400);

    const edited = await request(app).patch(`/api/portals/${id}/links/${a.body.data.id}`).set('Cookie', cookie).send({ label: 'Maquettes' });
    expect(edited.body.data).toMatchObject({ label: 'Maquettes', url: 'https://figma.com' });
    await request(app).delete(`/api/portals/${id}/links/${b.body.data.id}`).set('Cookie', cookie).expect(200);
    const portal = await request(app).get(`/api/portals/${id}`).set('Cookie', cookie);
    expect(portal.body.data.links.map((l: { label: string }) => l.label)).toEqual(['Maquettes']);
  });

  it('changes the slug, refusing one already taken', async () => {
    const first = await createPortal();
    const second = await createPortal();
    const id = first.res.body.data.id;
    const ok = await request(app).post(`/api/portals/${id}/update-slug`).set('Cookie', first.cookie).send({ slug: 'mon-client' });
    expect(ok.body.data.slug).toBe('mon-client');
    const taken = await request(app).post(`/api/portals/${second.res.body.data.id}/update-slug`).set('Cookie', second.cookie).send({ slug: 'mon-client' });
    expect(taken.body.error.message).toBe('This slug is already taken');
    expect((await request(app).post(`/api/portals/${id}/update-slug`).send({ slug: 'autre' })).status).toBe(401);
    const fresh = await request(app).post(`/api/portals/${id}/regenerate-slug`).set('Cookie', first.cookie);
    expect(fresh.body.data.slug).not.toBe('mon-client');
  });

  it('replaces the admin token: the old one stops working', async () => {
    const { res } = await createPortal();
    const { id, adminToken } = res.body.data;
    const next = await request(app).post(`/api/portals/${id}/regenerate-admin`).set('X-Admin-Token', adminToken);
    expect((await request(app).get(`/api/portals/${id}`).set('X-Admin-Token', adminToken)).status).toBe(404);
    expect((await request(app).get(`/api/portals/${id}`).set('X-Admin-Token', next.body.data.adminToken)).status).toBe(200);
  });

  it('deletes a portal and its links', async () => {
    const { res, cookie } = await createPortal();
    const { id } = res.body.data;
    await request(app).post(`/api/portals/${id}/links`).set('Cookie', cookie).send({ label: 'a', url: 'https://a.b' });
    await request(app).delete(`/api/portals/${id}`).set('Cookie', cookie).expect(200);
    expect(db.prepare('SELECT COUNT(*) AS n FROM portal_links').get()).toEqual({ n: 0 });
  });
});

describe('public portal', () => {
  it('asks for the PIN, then shows the links for a week', async () => {
    const { res, cookie } = await createPortal();
    const { id, slug } = res.body.data;
    await request(app).post(`/api/portals/${id}/links`).set('Cookie', cookie).send({ label: 'Drive', url: 'https://drive.google.com' });

    const locked = await request(app).get(`/api/public/${slug}`);
    expect(locked.body.data).toEqual({ requiresPin: true, accentColor: '#6366f1' });

    const wrong = await request(app).post(`/api/public/${slug}/verify`).send({ pin: '0000' });
    expect(wrong.body.data).toEqual({ valid: false, error: 'Incorrect PIN. 4 attempts remaining.' });

    const right = await request(app).post(`/api/public/${slug}/verify`).send({ pin: '1234' });
    expect(right.body.data).toEqual({ valid: true });
    const access = ([] as string[]).concat(right.headers['set-cookie'] ?? [])[0].split(';')[0];
    const open = await request(app).get(`/api/public/${slug}`).set('Cookie', access);
    expect(open.body.data).toMatchObject({ id, projectName: 'Site client', links: [{ label: 'Drive', position: 0 }] });
    expect(open.body.data.links[0]).not.toHaveProperty('portalId');
  });

  it('locks a client out after 5 wrong PINs', async () => {
    const { res } = await createPortal();
    const { slug } = res.body.data;
    for (let i = 0; i < 5; i++) await request(app).post(`/api/public/${slug}/verify`).send({ pin: '0000' });
    const locked = await request(app).post(`/api/public/${slug}/verify`).send({ pin: '1234' });
    expect(locked.body.data.error).toBe('Too many failed attempts. Please try again in 15 minutes.');
  });

  it('answers 404 for an unknown or malformed slug', async () => {
    expect((await request(app).get('/api/public/nope-nope')).status).toBe(404);
    expect((await request(app).get('/api/public/x')).status).toBe(404);
  });
});

it('reads dates written by the Prisma version', () => {
  db.prepare(`INSERT INTO portals (id, slug, admin_token, project_name, accent_color, created_at, updated_at)
    VALUES ('7c9e6679-7425-40de-944b-e07fc1f90ae7', 'old-one', 'x', 'Old', '#374151', 1751785912000, 1751785912000)`).run();
  return request(app).get('/api/public/old-one').expect(200);
});
