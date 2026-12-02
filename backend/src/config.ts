import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const production = process.env.NODE_ENV === 'production';

export const config = {
  // Deployed commit, shown by /health so a deploy can check itself.
  commit: process.env.APP_COMMIT || 'dev',
  port: Number(process.env.PORT ?? 5002),
  dbPath: process.env.DB_PATH ?? path.join(repoRoot, 'data/links.db'),
};
