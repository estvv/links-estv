import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

export type DB = Database.Database;

// The tables of the Prisma migration (web/prisma, 20260706065152_init), as
// they were: a database made by the Next.js version opens as is. Dates are
// stored as Prisma did, milliseconds since 1970.
const schema = `
CREATE TABLE IF NOT EXISTS "portals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "admin_token" TEXT NOT NULL,
    "project_name" TEXT NOT NULL,
    "pin_hash" TEXT,
    "accent_color" TEXT NOT NULL DEFAULT '#374151',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "portal_links" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portal_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'link',
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "portal_links_portal_id_fkey" FOREIGN KEY ("portal_id") REFERENCES "portals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "portals_slug_key" ON "portals"("slug");
CREATE INDEX IF NOT EXISTS "portal_links_portal_id_idx" ON "portal_links"("portal_id");
`;

export function openDatabase(file = config.dbPath): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(schema);
  return db;
}

// A stored date (milliseconds, or text for a default CURRENT_TIMESTAMP) as ISO.
export function iso(value: unknown): string {
  if (typeof value === 'number') return new Date(value).toISOString();
  const text = String(value);
  return new Date(/^\d+$/.test(text) ? Number(text) : text.replace(' ', 'T') + (text.includes('T') ? '' : 'Z')).toISOString();
}

export interface PortalRow {
  id: string;
  slug: string;
  admin_token: string;
  project_name: string;
  pin_hash: string | null;
  accent_color: string;
  created_at: unknown;
  updated_at: unknown;
}

export interface LinkRow {
  id: string;
  portal_id: string;
  label: string;
  url: string;
  icon: string;
  position: number;
  created_at: unknown;
  updated_at: unknown;
}

// A link as the API has always answered it (Prisma's field names).
export function toLink(row: LinkRow) {
  return {
    id: row.id,
    portalId: row.portal_id,
    label: row.label,
    url: row.url,
    icon: row.icon,
    position: row.position,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}
