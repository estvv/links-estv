import 'dotenv/config';
import { createApp } from './app.js';
import { config } from './config.js';
import { openDatabase } from './db.js';

const db = openDatabase();

const server = createApp(db).listen(config.port, () => {
  console.log(`links-estv backend on :${config.port}`);
});
server.requestTimeout = 30_000;
server.headersTimeout = 10_000;

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    db.close();
    process.exit(0);
  });
}
