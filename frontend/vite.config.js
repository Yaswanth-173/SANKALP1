import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The client calls `/api/...`. In development (and `vite preview`) that path is
// proxied to the Express server, so auth cookies stay first-party. In
// production, a Vercel rewrite forwards `/api` to the Render backend.
const apiProxy = {
  '/api': {
    // Dev-only override (read by Node, never bundled), e.g. to point at a test API on another port.
    target: process.env.API_PROXY_TARGET || 'http://localhost:5000',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    port: 4173,
    proxy: apiProxy,
  },
});
