import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  define: {
    __PSYBER_HOSTED__: JSON.stringify(process.env.VERCEL === '1' || process.env.PSYBER_HOSTED === 'true'),
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    watch: {
      ignored: [
        '**/browser_test/**',
        '**/bundles/**',
        '**/docs/**',
        '**/supabase/**',
        '**/dist/**',
        '**/*.tsbuildinfo',
      ],
    },
    proxy: {
      // Preserve the browser-facing host so the backend rewrites proxied page
      // assets back through the same origin as the app.
      '/api': { target: 'http://localhost:3000', changeOrigin: false },
    },
  },
});
