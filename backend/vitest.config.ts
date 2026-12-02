import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { env: { NODE_ENV: 'test', HMAC_SECRET: 'test-secret' }, testTimeout: 20_000 } });
