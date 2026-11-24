import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import llmPlugin from './server/llmPlugin.js';

// .env.local (git-ignored) holds ANTHROPIC_API_KEY. It is read here, on the server only;
// only VITE_-prefixed variables ever reach the browser, so the key never does.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), llmPlugin(env)],
    server: { host: true },
  };
});
