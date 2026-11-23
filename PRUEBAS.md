# Pruebas y CI

Cómo se prueba la web y qué verifica la CI. Vale para personas y para asistentes de IA.

## 1. Resumen

| Nivel | Herramienta | Comando | ¿Sale a la red? |
|---|---|---|---|
| Unitarias y de componentes | Vitest 5 + `jsdom` + Testing Library | `npm test` (`npm run test:watch` en modo watch) | **No**: MSW simula los servicios |
| Prueba de humo contra producción | `scripts/smoke.mjs` | `npm run smoke` (con `npm run dev` corriendo) | Sí, solo lecturas |
| CI | GitHub Actions | automática en cada push a `main` y en cada PR | No |

## 2. Tests (Vitest)

- **Configuración:** bloque `test` de `vite.config.ts` (`environment: 'jsdom'`, `setupFiles: ['./src/test/setup.ts']`, `include: ['src/**/*.test.{ts,tsx}']`).
- **Ubicación:** cada `*.test.ts(x)` va junto al archivo que prueba y respeta las reglas de `IMPORTS.md` (§8).
- **`src/test/setup.ts`:**
  - Carga los *matchers* de `@testing-library/jest-dom`.
  - Arranca MSW con `onUnhandledRequest: 'error'`: **una petición sin handler hace fallar el test**, así que ningún test llega a Render.
  - Después de cada test, limpia el DOM, los handlers y el `sessionStorage`.
- **`src/test/msw/handlers.ts`:**
  - Respuestas por defecto: `POST /auth/login` devuelve tokens de prueba, y `GET /history/` devuelve la fixture si el Bearer es correcto y 401 si no.
  - Las URLs se arman con `env.authUrl` y `env.crudUrl`, igual que los clientes.
  - Cada test puede sobrescribirlas con `server.use(http.get(...))`.
- **`src/test/fixtures/`:** respuestas tipadas con los esquemas generados, para que una fixture que no coincide con el contrato no compile. Hoy solo hay `history.ts`, escrita a mano y sin datos reales: cuatro sesiones con señal sintética (`historySessionsWithSamples`) y su versión sin muestras (`historyFixture`).
- **`src/test/auth.tsx`:** `withSession()` inyecta la sesión por `AuthContext` y pone los tokens de prueba que acepta MSW. El usuario de prueba es inventado.
- **`setup.ts`** también vacía la caché de `/history/` (`resetHistoryStore`) después de cada test.
- **No usar datos reales en fixtures** sin anonimizarlos: son datos de salud.

### Qué cubren hoy

| Archivo | Comprueba |
|---|---|
| `src/shared/config/env.test.ts` | Valores por defecto del proxy, URLs de producción sin barra final, rechazo de un polling menor de 5 s y de una URL vacía |
| `src/shared/auth/token-store.test.ts` | Access en memoria y refresh en `sessionStorage`; nada en `localStorage`; renovar el access conserva el refresh; `clearTokens` |
| `src/shared/api/clients.test.ts` | Login seguido de `GET /history/` con Bearer; forma de los query params; sin sesión no se envía `Authorization` y el 401 llega como `error`; una URL base distinta por servicio |
| `src/app/routes.test.tsx` | Sin sesión, `/history` y las rutas desconocidas llevan a `/login` |
| `src/shared/domain/dates.test.ts`, `history-entry.test.ts` | Fechas en UTC y hora local, grupos por semana, «hoy», mes en curso, etiqueta de ritmo y SpO2 en PineTime |
| `src/shared/domain/metrics.test.ts`, `ppg-signal.test.ts` | Paridad con la app: métricas por alias, `value` como texto, SpO2 normalizado, HRV a ms, detrend a 260 puntos y picos sistólicos |
| `src/shared/domain/captures.test.ts`, `report.test.ts`, `user.test.ts` | Agrupación en capturas (≤ 15 s, mismo reloj), agregación, resumen del mes, umbrales y textos del reporte, iniciales, edad y fechas del perfil |
| `src/shared/api/history-mapper.test.ts`, `history-store.test.ts` | Conversión de `/history/` al dominio; caché: primera página sin muestras, señal de una sola sesión, polling con `limit=10`, borrado, error de red y reinicio |
| `src/features/history/pages/HistoryPage.test.tsx` | Datos de la API, selección, enlace al reporte, borrado con `DELETE`, cuenta sin capturas (todo en cero), estados de carga y error, y scroll infinito de la lista (tandas de 20 con `offset`, error y reintento) |
| `src/features/dashboard/pages/DashboardPage.test.tsx` | Última captura agrupada con señal, resumen del mes y cuenta sin capturas (en cero, panel vacío) |
| `src/features/profile/pages/ProfilePage.test.tsx` | Identidad, ciudad, peso, talla, relojes, cuenta sin registros (en cero) y fallo parcial de una petición |
| `src/features/reports/pages/ReportPage.test.tsx` | El reporte usa la caché del historial, textos de FA y SpO2 según el caso, y aviso si la captura no está en memoria |

## 3. Prueba de humo (`npm run smoke`)

Comprueba, desde `localhost:5173` y a través del proxy de Vite, que la web llega a los servicios reales. Envía el mismo header `Origin` que mandaría el navegador.

```bash
npm run dev                                         # terminal 1
npm run smoke                                       # terminal 2: sin cuenta
SMOKE_EMAIL=... SMOKE_PASSWORD=... npm run smoke    # terminal 2: con cuenta
```

| Modo | Peticiones | Esperado |
|---|---|---|
| Sin cuenta | `GET /` de los dos servicios · `POST /auth/login` con un email mal formado · `GET /history/` sin token | 200 · **422** (MS-Auth lo rechaza antes de consultar la BD) · 401 |
| Con cuenta | Login · `GET /auth/me` · `GET /history/?limit=1&include_samples=false` | 200 · 200 · 200 |

- **Solo hace lecturas.** No registra usuarios ni borra nada.
- **No imprime datos de salud:** solo códigos HTTP, tiempos y cantidades.
- Usa una cuenta de prueba acordada con el equipo, no la de un paciente.
- `SMOKE_BASE` cambia el origen (por ejemplo, `http://localhost:4173` con `npm run preview`).

## 4. CI (`.github/workflows/ci.yml`)

Corre en Ubuntu con Node 22 y `npm ci`. Los pasos van en este orden y cualquiera que falle detiene el resto:

1. `npm run lint`: OxLint (ignora `dist/` y `generated/`).
2. `npm run check:imports`: reglas de `IMPORTS.md`.
3. **Cliente al día:** `npm run api:generate` seguido de `git diff --exit-code -- src/shared/api/generated`. Falla si alguien actualizó `openapi/` sin regenerar o editó `generated/` a mano. No llama a Render.
4. `npm run typecheck`: TypeScript `strict`.
5. `npm test`: Vitest.
6. `npm run build`: build de producción.

Para reproducirla en local antes de abrir un PR:

```bash
npm ci && npm run lint && npm run check:imports && npm run api:generate && git diff --exit-code -- src/shared/api/generated && npm run typecheck && npm test && npm run build
```

## 5. Notas de versiones

- **Vitest 5.0.** `vitest@4.1` dispara un error de npm 10.9 (`Cannot read properties of null (reading 'edgesOut')`), y `vitest@4.0` no soporta Vite 8: traería una segunda copia, Vite 7. Vitest 5.0.5 instala limpio y comparte el Vite 8 del proyecto.
- **MSW 2.15 y jest-dom 6.10.** Son las últimas versiones de las majors anteriores (la 3 y la 7 salieron en septiembre y agosto de 2026). Se puede subir cuando el equipo lo decida.
