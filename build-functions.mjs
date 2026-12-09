// Bundles each server/*.ts into one self-contained file: supabase/functions/<name>/index.ts
// (single files can be pasted into the Supabase dashboard or deployed with the CLI).
import { build } from 'esbuild';
import { readdirSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
const fns = readdirSync('server').filter(f => f.endsWith('.ts')).map(f => f.replace('.ts', ''));
for (const name of fns) {
  const r = await build({ entryPoints: [`server/${name}.ts`], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', write: false, external: ['npm:*', 'https:*'], logLevel: 'error' });
  rmSync(`supabase/functions/${name}`, { recursive: true, force: true }); mkdirSync(`supabase/functions/${name}`, { recursive: true });
  writeFileSync(`supabase/functions/${name}/index.ts`, `// @ts-nocheck\n// Generated from server/${name}.ts by build-functions.mjs. Edit the source, not this file.\n` + r.outputFiles[0].text);
  console.log('built', name, r.outputFiles[0].text.length, 'bytes');
}
