/// <reference types="node" />

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequestHandler } from 'expo-server/adapter/vercel';

// The working directory differs between a repository-root and an apps/web root deployment.
const candidates = [
  join(__dirname, '..', 'dist/server'),
  join(process.cwd(), 'dist/server'),
  join(process.cwd(), 'apps/web/dist/server'),
];
const build = candidates.find((dir) => existsSync(join(dir, '_expo/routes.json'))) ?? candidates[0];

export default createRequestHandler({ build });
