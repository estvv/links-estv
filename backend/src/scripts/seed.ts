// Demo data for local dev: portals "fixture" (PIN 1234) and "demo" (PIN 5678).
//   npm run db:seed        (replaces every portal)
// Their admin tokens are admin-fixture-token-001 and admin-demo-token-002
// (header X-Admin-Token).
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { openDatabase } from '../db.js';

const db = openDatabase();

const portals = [
  {
    slug: 'fixture',
    adminToken: 'admin-fixture-token-001',
    projectName: 'Fixture Project',
    pin: '1234',
    accentColor: '#6366f1',
    links: [
      { label: 'Notion', url: 'https://www.notion.so/product', icon: 'globe', position: 0 },
      { label: 'Figma', url: 'https://www.figma.com/community', icon: 'globe', position: 1 },
      { label: 'Linear', url: 'https://linear.app', icon: 'globe', position: 2 },
      { label: 'Google Drive', url: 'https://drive.google.com', icon: 'globe', position: 3 },
      { label: 'Google Docs', url: 'https://docs.google.com/document/d/1xBHQE', icon: 'globe', position: 4 },
      { label: 'GitHub', url: 'https://github.com', icon: 'globe', position: 5 },
      { label: 'Vercel', url: 'https://vercel.com', icon: 'globe', position: 6 },
      { label: 'CodePen', url: 'https://codepen.io', icon: 'globe', position: 7 },
      { label: 'Supabase', url: 'https://supabase.com', icon: 'globe', position: 8 },
      { label: 'Neon', url: 'https://neon.tech', icon: 'globe', position: 9 },
      { label: 'Slack', url: 'https://slack.com', icon: 'globe', position: 10 },
      { label: 'Discord', url: 'https://discord.gg/example', icon: 'globe', position: 11 },
      { label: 'Telegram', url: 'https://t.me/example', icon: 'globe', position: 12 },
      { label: 'WhatsApp', url: 'https://wa.me/1234567890', icon: 'globe', position: 13 },
      { label: 'X / Twitter', url: 'https://x.com', icon: 'globe', position: 14 },
      { label: 'LinkedIn', url: 'https://www.linkedin.com', icon: 'globe', position: 15 },
      { label: 'Instagram', url: 'https://www.instagram.com', icon: 'globe', position: 16 },
      { label: 'TikTok', url: 'https://www.tiktok.com', icon: 'globe', position: 17 },
      { label: 'Reddit', url: 'https://www.reddit.com', icon: 'globe', position: 18 },
      { label: 'Trello', url: 'https://trello.com', icon: 'globe', position: 19 },
      { label: 'Calendly', url: 'https://calendly.com', icon: 'globe', position: 20 },
      { label: 'Canva', url: 'https://www.canva.com', icon: 'globe', position: 21 },
      { label: 'YouTube', url: 'https://www.youtube.com', icon: 'globe', position: 22 },
      { label: 'Spotify', url: 'https://open.spotify.com', icon: 'globe', position: 23 },
      { label: 'Stripe', url: 'https://stripe.com', icon: 'globe', position: 24 },
      { label: 'Stack Overflow', url: 'https://stackoverflow.com', icon: 'globe', position: 25 },
      { label: 'Email Me', url: 'mailto:hello@example.com', icon: 'globe', position: 26 },
    ],
  },
  {
    slug: 'demo',
    adminToken: 'admin-demo-token-002',
    projectName: 'Demo Project',
    pin: '5678',
    accentColor: '#f97316',
    links: [
      { label: 'Etsy Store', url: 'https://www.etsy.com', icon: 'globe', position: 0 },
      { label: 'Instagram', url: 'https://www.instagram.com', icon: 'globe', position: 1 },
      { label: 'Contact', url: 'mailto:contact@fixture.com', icon: 'globe', position: 2 },
    ],
  },
];

console.log('Seeding database...');
db.exec('DELETE FROM portal_links; DELETE FROM portals;');
const now = Date.now();
for (const p of portals) {
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO portals (id, slug, admin_token, project_name, pin_hash, accent_color, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, p.slug, bcrypt.hashSync(p.adminToken, 12), p.projectName, bcrypt.hashSync(p.pin, 10), p.accentColor, now, now);
  for (const l of p.links) {
    db.prepare(`INSERT INTO portal_links (id, portal_id, label, url, icon, position, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(crypto.randomUUID(), id, l.label, l.url, l.icon, l.position, now, now);
  }
  console.log(`Created ${p.slug} portal: /p/${p.slug} (id ${id})`);
}
console.log('Done seeding.');
db.close();
