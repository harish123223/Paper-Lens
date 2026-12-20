import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    target: 'es2022',
    ...(mode === 'portable' && {
      outDir: 'portable', assetsInlineLimit: 20_000_000,
      cssCodeSplit: false, modulePreload: false,
      rollupOptions: { output: { inlineDynamicImports: true } }
    })
  }
}))
