import { defineConfig, loadEnv } from 'vite';
import { chatProxyPlugin } from './server/chatProxyPlugin';

export default defineConfig(({ mode }) => {
  // The empty prefix also reads variables without VITE_. Keep them on the server: never pass them to `define`.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      chatProxyPlugin({
        apiKey: env.LLM_API_KEY,
        baseUrl: env.LLM_BASE_URL,
        model: env.LLM_MODEL,
        fallbackModels: env.LLM_FALLBACK_MODELS,
      }),
    ],
    build: {
      // Phaser alone is ~1.5 MB minified; keep it in its own cacheable chunk.
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: { manualChunks: { phaser: ['phaser'] } },
      },
    },
  };
});
