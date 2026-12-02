import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const BACKEND_TARGET = 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/auth': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/books': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/genres': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/users': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/borrow-requests': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/bookings': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/spaces': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/admin': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/reviews': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/api': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
    },
  },
});
