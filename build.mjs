// Build: node build.mjs        → dist/   (production, minified)
//        node build.mjs --dev  → dist/   (with source maps)
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
const dev = process.argv.includes('--dev');
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
await build({
  entryPoints: { app: 'src/main.tsx' }, bundle: true, format: 'esm', outdir: 'dist', minify: !dev, sourcemap: dev,
  target: ['es2020'], jsx: 'automatic', loader: { '.css': 'css' }, define: { 'process.env.NODE_ENV': dev ? '"development"' : '"production"' },
  nodePaths: process.env.NODE_PATH ? process.env.NODE_PATH.split(':') : [], logLevel: 'info',
});
cpSync('index.html', 'dist/index.html'); cpSync('public', 'dist', { recursive: true });
cpSync(existsSync('config.js') ? 'config.js' : 'config.example.js', 'dist/config.js');
writeFileSync('dist/404.html', '<!doctype html><meta http-equiv="refresh" content="0;url=./">');
