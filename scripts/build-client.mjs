import { build } from 'esbuild'
import pkg from '../package.json' with { type: 'json' }

// DSH supplies these shared modules when the browser loads the settings card.
await build({
  entryPoints: ['src/client/index.ts'],
  outfile: 'lib/client.js',
  tsconfig: 'tsconfig.client.json',
  platform: 'browser',
  target: 'es2022',
  format: 'cjs',
  bundle: true,
  external: ['react', '@deepseek-ai/*', 'zod'],
  loader: { '.css': 'text' },
  sourcemap: 'external',
  banner: {
    js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {var module = { exports: {} }; var exports = module.exports;`,
  },
  footer: { js: 'return module.exports; } });' },
})
