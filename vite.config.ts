import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Scene3D di-lazy-load (React.lazy), sehingga Three.js otomatis menjadi chunk terpisah (NFR-01).
export default defineConfig({ plugins: [react()], build: { chunkSizeWarningLimit: 1200 } });
