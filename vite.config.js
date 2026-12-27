
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const rutaLocal = (ruta) => fileURLToPath(new URL(ruta, import.meta.url))

const SUSTITUCIONES_DEMO = [
  ['transporte.js', './src/demo/transporteDemo.js'],
  ['AvisoEntorno.jsx', './src/demo/componentes/AvisoDemostracion.jsx'],
  ['AccesoDemostracion.jsx', './src/demo/componentes/AccesoDemoLocal.jsx'],
  ['MapaReferencial.jsx', './src/demo/componentes/MapaDemo.jsx'],
  ['VideoEducativo.jsx', './src/demo/componentes/VideoDemo.jsx'],
].map(([archivo, destino]) => ({ find: new RegExp(`^.*/${archivo.replace('.', '\\.')}$`), replacement: rutaLocal(destino) }))

const VARIABLES_DEMO = {
  VITE_DEMOSTRACION_LOCAL: 'true',
  VITE_DEMOSTRACION_AISLADA: 'true',
  VITE_ENTORNO_DEMOSTRATIVO: 'false',
  VITE_TURNSTILE_CLAVE_SITIO: '',
  VITE_URL_AUTENTICACION: 'https://demostracion.invalid',
  VITE_URL_CLINICO: 'https://demostracion.invalid',
  VITE_URL_AGENDA: 'https://demostracion.invalid',
}

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'demo' ? {
    define: Object.fromEntries(Object.entries(VARIABLES_DEMO).map(([nombre, valor]) => [`import.meta.env.${nombre}`, JSON.stringify(valor)])),
    resolve: { alias: SUSTITUCIONES_DEMO },
    build: { outDir: 'dist-demo' },
  } : {}),
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    env: {
      VITE_URL_AUTENTICACION: 'http://localhost:8081',
      VITE_URL_CLINICO: 'http://localhost:8082',
      VITE_URL_AGENDA: 'http://localhost:8083',
    },
    maxWorkers: Math.max(2, Math.floor(availableParallelism() / 2)),
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'json-summary', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/main.jsx', 'src/setupTests.js'],
    },
  },
}))
