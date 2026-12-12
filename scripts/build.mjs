import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const mode = process.argv[2];
const demo = mode === '--demo' || mode === '--demo-base';
const nested = mode === '--demo-base' || mode === '--base';
const site = process.env.BASE_PATH;
const folder = demo ? nested ? 'dist-demo-base' : 'dist-demo' : nested ? 'dist-base' : 'dist';
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', DEMO_CONTENT: demo ? '1' : '0', SITE_OUT_DIR: `./${folder}`,
  BASE_PATH: nested ? '/research-preview' : site || '/' };

function run(path, args) {
  const result = spawnSync(process.execPath, [resolve(path), ...args], { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run('node_modules/astro/bin/astro.mjs', ['build']);
run('node_modules/pagefind/lib/runner/bin.cjs', ['--site', folder]);
