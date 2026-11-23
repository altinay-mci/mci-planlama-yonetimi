import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base:process.env.MCI_PORTAL_ENABLED==='true'?'/planning/':'/', plugins: [react()], server: { port: 5173, strictPort: true, watch: { usePolling: process.platform === 'win32', interval: 1000 }, proxy: { '/__lan': { target: 'http://127.0.0.1:3100' }, '/api': { target: 'http://127.0.0.1:3100' } } } });
