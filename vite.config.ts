import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Phaser alone is ~1.5 MB minified; keep it in its own cacheable chunk.
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: { manualChunks: { phaser: ['phaser'] } },
    },
  },
});
