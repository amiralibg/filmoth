import { defineConfig } from 'vite';
export default defineConfig({ server: { fs: { allow: ['..'] } }, build: { assetsInlineLimit: 2048, target: 'es2022' } });
