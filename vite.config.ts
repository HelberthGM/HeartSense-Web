/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'

import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

// Servicios en Render. Se pueden cambiar (p. ej. a un backend local) con
// AUTH_PROXY_TARGET y CRUD_PROXY_TARGET en .env.local; no llevan prefijo VITE_
// porque solo los usa este archivo y no deben llegar al navegador.
const DEFAULT_AUTH_TARGET = 'https://ms-auth-as.onrender.com'
const DEFAULT_CRUD_TARGET = 'https://ms-crud.onrender.com'

// Render duerme los servicios gratuitos: el primer arranque puede tardar ~120 s.
const COLD_START_TIMEOUT_MS = 130_000

// /api/auth/* → MS-Auth y /api/crud/* → MS-CRUD. El navegador solo habla con el
// servidor de Vite (mismo origen), así que no depende de qué orígenes acepte cada
// servicio por CORS: esa configuración la controla el equipo del backend en Render y
// puede cambiar sin aviso.
function serviceProxy(prefix: string, target: string): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    rewrite: (path) => path.replace(new RegExp(`^${prefix}`), '') || '/',
    timeout: COLD_START_TIMEOUT_MS,
    proxyTimeout: COLD_START_TIMEOUT_MS,
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), '')
  const proxy: Record<string, ProxyOptions> = {
    '/api/crud': serviceProxy('/api/crud', fileEnv.CRUD_PROXY_TARGET || DEFAULT_CRUD_TARGET),
    '/api': {
      target: fileEnv.AUTH_PROXY_TARGET || DEFAULT_AUTH_TARGET,
      changeOrigin: true,
      rewrite: (path: string) => {
        // /api/auth/login -> /auth/login
        return path.replace(/^\/api/, '') || '/';
      },
      timeout: COLD_START_TIMEOUT_MS,
      proxyTimeout: COLD_START_TIMEOUT_MS,
    },
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        // Alias @/ → src/ (IMPORTS.md §4). Debe coincidir con "paths" en tsconfig.app.json.
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, proxy },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      restoreMocks: true,
    },
  }
})
