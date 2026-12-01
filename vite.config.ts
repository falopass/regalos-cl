import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  // Assets are served from /assets/ by Workers, so URLs emitted inside CSS (fonts) must include that prefix.
  base: '/assets/',
  publicDir: false,
  plugins: [tailwindcss()],
  build: {
    outDir: 'public/assets',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'src/client/app.ts'),
        admin: resolve(__dirname, 'src/client/admin.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunk-[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((n) => n.endsWith('.css'))) {
            return 'styles.css';
          }
          return '[name][extname]';
        },
      },
    },
  },
});
