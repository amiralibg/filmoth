import { defineConfig } from 'vite';
process.env.VITE_SITE_URL ??= 'https://filmoth.amiralibg.xyz'; // here and not in .env, because the host writes its own .env into the build
export default defineConfig({ server: { fs: { allow: ['..'] } }, build: { assetsInlineLimit: 2048, target: 'es2022' } });
