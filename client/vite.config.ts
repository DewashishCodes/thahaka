import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Dev only: the Express server runs on 3000 (npm run dev starts both).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
