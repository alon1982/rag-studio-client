import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// base './' 必须：Electron 打包后以 file:// 加载，相对路径才能找到资源
export default defineConfig({
  base: './',
  plugins: [vue()],
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 }
});
