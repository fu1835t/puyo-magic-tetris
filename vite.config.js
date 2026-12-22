import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    base: './',
    plugins: [react()],
    define: {
      __ENV__: JSON.stringify({
        GOOGLE_APP_SCRIPT_URL: env.GOOGLE_APP_SCRIPT_URL || env.VITE_GOOGLE_APP_SCRIPT_URL || '',
        PASS_THRESHOLD: env.PASS_THRESHOLD || env.VITE_PASS_THRESHOLD || '1500',
      }),
    },
  };
});
