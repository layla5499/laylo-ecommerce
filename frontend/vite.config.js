import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Listen on every network interface so phones/tablets on the same Wi-Fi can open
    // http://<this-PC's-IPv4>:5173. Only this port needs to be reachable: the API stays on
    // 127.0.0.1 and is reached through the proxy below, which keeps cookies first-party (same origin).
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      // 127.0.0.1 (not "localhost") because the API binds to IPv4 loopback in development.
      '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:5000', changeOrigin: true },
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          motion: ['framer-motion'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.js',
  },
});
