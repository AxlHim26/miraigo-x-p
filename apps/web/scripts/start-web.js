const { spawnSync } = require('node:child_process');

const expoCli = require.resolve('expo/bin/cli');
const options = ['start', '--web', '--localhost', '--port', '3001', '--max-workers', '2'];
const result = spawnSync(process.execPath, [expoCli, ...options, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, MIRAIGO_WEB_DEV: '1', EXPO_NO_METRO_LAZY: '1' },
});

if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
