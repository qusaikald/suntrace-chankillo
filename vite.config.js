import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// GitHub Pages serves the app from https://qusaikald.github.io/suntrace-chankillo/,
// so production builds use that base path. The dev server keeps "/" (http://localhost:5173/).
// Data URLs already use import.meta.env.BASE_URL, so they follow this setting automatically.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/suntrace-chankillo/' : '/',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  build: {
    // The ArcGIS Maps SDK, Map Components and Calcite make up almost all of the main chunk
    // (about 6.3 MB minified, about 1.7 MB gzip in the Milestone 09 build). That size is expected
    // for a 3D SceneView app, so the warning limit is raised. Manual vendor splitting was removed
    // because the production preview rendered a blank page with it.
    chunkSizeWarningLimit: 7000,
  },
}))