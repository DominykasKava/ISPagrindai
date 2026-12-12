import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api užklausos per proxy keliauja į ASP.NET Core backend'ą,
// todėl cookie veikia be CORS (tas pats origin).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000'
    }
  }
});
