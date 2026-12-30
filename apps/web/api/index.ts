/// <reference types="node" />

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequestHandler } from 'expo-server/adapter/vercel';

// In a monorepo Vercel starts the function from the repository root, not from this app's folder,
// so look next to this file first and fall back to the working directory.
const build = [join(__dirname, '../dist/server'), join(process.cwd(), 'dist/server')]
  .find((folder) => existsSync(join(folder, '_expo/routes.json')));

if (!build) throw new Error('The web build is missing: dist/server/_expo/routes.json was not deployed.');

export default createRequestHandler({ build });
