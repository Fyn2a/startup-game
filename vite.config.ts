import { defineConfig, loadEnv } from 'vite';
import { chatOptionsFromEnv } from './server/chatCore';
import { chatProxyPlugin } from './server/chatProxyPlugin';

export default defineConfig(({ mode }) => {
  // The empty prefix also reads variables without VITE_. Keep them on the server: never pass them to `define`.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [chatProxyPlugin(chatOptionsFromEnv(env))],
    build: {
      // Phaser alone is ~1.5 MB minified; keep it in its own cacheable chunk.
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: { manualChunks: { phaser: ['phaser'] } },
      },
    },
  };
});
