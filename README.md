# 📡 HeartSense Web (parte web de PPG Capture Platform)

Interfaz web de **PPG Capture Platform**, plataforma para adquisición, visualización y exportación de señal PPG desde relojes inteligentes (app Flutter).

**Importante:** esta parte web **no conecta directamente con los smartwatch**. Es un cliente independiente de **MS-Auth** (cuenta y JWT) y **MS-CRUD** (historial y datos), donde ya están almacenados los datos capturados por la app Flutter. Sus funciones principales son:

- Visualizar la señal PPG y las sesiones registradas en el backend.
- **Descargar reportes** de los datos para mostrarlos al cardiólogo.

Esta parte web complementa a la app Flutter (arquitectura por capas con separación estricta entre UI, orquestación de captura, dominio de señal y persistencia), pensada para trazabilidad clínica/técnica de la señal.

**Objetivo del diseño:** facilitar el mantenimiento, la trazabilidad clínica/técnica de la señal y la extensión a nuevos dispositivos sin degradar la base existente.

## Stack y versiones

| Herramienta | Versión | Notas |
| --- | --- | --- |
| Node.js | >= 20 (probado con 22.17) | LTS recomendada |
| npm | 10.x (probado con 10.9.2) | |
| React | ^19.2 (instalado 19.3.0) | `react` + `react-dom` |
| React Router | ^7.18 | `react-router-dom` |
| Vite | ^8.3 (instalado 8.3.3) | `@vitejs/plugin-react` ^6 |
| TypeScript | ~6.0.3 | `strict`; ver [ADR 0003](#typescript) |
| openapi-typescript + openapi-fetch | ~7.13 + ~0.17 | Cliente generado del OpenAPI; ver [`API.md`](API.md) (ADR 0004) |
| Zod | ^4.6 | Validación de las variables `VITE_*` (y de formularios en la F1) |
| Vitest + Testing Library + MSW | ^5.0 + ^16.3 + ^2.15 | Tests con `jsdom`; MSW simula MS-Auth y MS-CRUD |
| OxLint | ^1.81 (instalado 1.87.0) | plugins `react`, `typescript` y `oxc` |
| Módulo JS | ESM (`"type": "module"`) | usar `import`/`export` |

Versiones exactas de dependencias: ver `package-lock.json`.

## Requisitos

- Node.js y npm instalados.
- Nada más: en desarrollo, el proxy de Vite habla con los servicios de producción en Render. Para usar un backend local, ver [Variables de entorno](#variables-de-entorno).

## Puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar el dev server (HMR en http://localhost:5173)
npm run dev

# 3. (Opcional) Comprobar que el proxy llega a MS-Auth y MS-CRUD, en otra terminal
npm run smoke
```

No hace falta crear un `.env`: los valores por defecto sirven para desarrollo. Si necesitas cambiar algo, copia `.env.example` a `.env.local`.

> **Cold start:** los servicios de Render se duermen. La primera petición puede tardar hasta ~2 minutos; el proxy espera 130 s antes de cortar.

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR en `localhost:5173` y proxy `/api/auth`, `/api/crud` |
| `npm run build` | Verifica tipos (`tsc -b`) y genera el build de producción en `dist/` |
| `npm run typecheck` | Verifica tipos sin compilar (`tsc -b`) |
| `npm run preview` | Sirve el build de producción localmente (con el mismo proxy) |
| `npm run lint` | Lint con OxLint |
| `npm run check:imports` | Verifica las reglas de [`IMPORTS.md`](IMPORTS.md) |
| `npm test` / `npm run test:watch` | Tests con Vitest (una vez / en modo watch) |
| `npm run api:pull` | Descarga el `/openapi.json` de producción de MS-Auth y MS-CRUD a `openapi/` |
| `npm run api:generate` | Regenera los tipos en `src/shared/api/generated/` desde `openapi/` |
| `npm run smoke` | Prueba de humo contra los servicios reales a través de `npm run dev` |

## Cliente de la API

Los tipos del cliente **se generan del OpenAPI, no se escriben a mano** (ADR 0004 del proyecto, `openapi-typescript` + `openapi-fetch`). La guía completa está en [`API.md`](API.md): archivos, URLs base y proxy, uso, avisos del contrato, qué hacer cuando el backend cambia y el `overrides` para TypeScript 6.

```bash
npm run api:pull && npm run api:generate   # actualiza openapi/ y regenera src/shared/api/generated/
```

## Variables de entorno

Todas las variables que llegan al navegador se prefijan con `VITE_`, se leen **solo** en `src/shared/config/env.ts` y se validan con Zod al arrancar. Ninguna puede contener secretos.

| Variable | Desarrollo (por defecto) | Producción (`.env.production`) | Descripción |
| --- | --- | --- | --- |
| `VITE_AUTH_URL` | `/api/auth` (proxy de Vite) | `https://ms-auth-as.onrender.com` | URL base de MS-Auth |
| `VITE_CRUD_URL` | `/api/crud` (proxy de Vite) | `https://ms-crud.onrender.com` | URL base de MS-CRUD |
| `VITE_POLL_INTERVAL_MS` | `15000` | `15000` | Polling de `/history` en la vista "en vivo" (F2); mínimo 5000 |
| `AUTH_PROXY_TARGET` | Render | — | Destino del proxy `/api/auth` (solo `vite.config.ts`) |
| `CRUD_PROXY_TARGET` | Render | — | Destino del proxy `/api/crud` (solo `vite.config.ts`) |

**Por qué el proxy:** con el proxy, el navegador habla solo con Vite (mismo origen) y Vite reenvía a Render. Así, el desarrollo no depende de los orígenes que acepte cada servicio por CORS. El 26-oct-2026 los despliegues `ms-auth-as` y `ms-crud` aceptaban cualquier origen, incluido `localhost:5173`. Los anteriores solo aceptaban `localhost:3000` (y `8080` en MS-CRUD). Esa configuración la controla el equipo del backend y puede cerrarse.

**En producción** el dominio de la web debe estar permitido por CORS en los dos servicios. Hoy lo está porque aceptan cualquier origen; si se restringe, debe agregarse a `CORS_ORIGINS` (MS-CRUD) y `FRONTEND_URL` (MS-Auth) en Render. Si no se puede, el respaldo del ADR 0001 es un proxy en el hosting y `VITE_AUTH_URL=/api/auth`, `VITE_CRUD_URL=/api/crud`.

`.env` y `*.local` están en `.gitignore`: nunca se commitean. `.env.production` sí, porque solo tiene URLs públicas.

## Tests y CI

- Tests con Vitest + Testing Library + MSW, junto al archivo que prueban. **Ningún test sale a la red real.**
- Prueba de humo contra los servicios reales: `npm run smoke`.
- CI (`.github/workflows/ci.yml`), en cada push a `main` y en cada PR: `lint` → `check:imports` → cliente generado al día → `typecheck` → `test` → `build`.

Detalle en [`PRUEBAS.md`](PRUEBAS.md).

## Documentos del repo

| Documento | Contenido |
| --- | --- |
| [`SPEC.md`](SPEC.md) | **Reglas de programación del repo (personas e IA). Empieza aquí** |
| [`API.md`](API.md) | Cliente generado del OpenAPI, proxy, uso y avisos del contrato |
| [`PETICIONES.md`](PETICIONES.md) | Los endpoints de MS-Auth y MS-CRUD uno por uno (sin MS-PPG ni `/ppg_samples`, que la web no usa) |
| [`IMPORTS.md`](IMPORTS.md) | Reglas de imports y de ubicación del código |
| [`ESTILOS.md`](ESTILOS.md) | Tokens de diseño obligatorios |
| [`PRUEBAS.md`](PRUEBAS.md) | Tests, prueba de humo y CI |

## Estructura del proyecto

```
.
├── .github/workflows/ci.yml  # CI
├── index.html                # Punto de entrada HTML
├── vite.config.ts            # Vite + React, alias @/, proxy /api/* y config de Vitest
├── tsconfig.json             # Referencias a tsconfig.app.json (src/) y tsconfig.node.json (vite.config.ts)
├── .oxlintrc.json            # Reglas de lint (ignora generated/)
├── .env.example              # Variables que se pueden sobrescribir en .env.local
├── .env.production           # URLs de Render para el build
├── API.md, PETICIONES.md, IMPORTS.md, ESTILOS.md, PRUEBAS.md  # Ver "Documentos del repo"
├── openapi/                  # Copias versionadas del /openapi.json de MS-Auth y MS-CRUD
├── scripts/                  # check-imports.mjs, pull-openapi.mjs, smoke.mjs
├── public/                   # Estáticos servidos en la raíz (favicon, icons.svg)
└── src/
    ├── main.tsx              # Bootstrap de React (StrictMode + createRoot)
    ├── app/
    │   ├── App.tsx           # Composición: AuthProvider + RouterProvider
    │   ├── router.tsx        # Rutas y guardas de sesión
    │   ├── HomeRedirect.tsx  # `/` → panel o login según la sesión
    │   └── pages/NotFoundPage.tsx  # 404 con CTA según haya sesión
    ├── features/
    │   ├── auth/             # Login y registro
    │   │   ├── index.ts      # authRoutes
    │   │   ├── pages/LoginPage.tsx
    │   │   ├── components/   # LoginForm, RegisterForm, BrandPanel, FormField
    │   │   ├── next-path.ts  # Valida el `next` del login (solo rutas internas)
    │   │   ├── schemas.ts    # Validación Zod (login y registro)
    │   │   └── use-locations.ts  # País → región → ciudad desde MS-CRUD
    │   ├── dashboard/        # Panel con última captura y resumen del mes
    │   ├── history/          # Historial de capturas
    │   ├── profile/          # Perfil y datos de salud
    │   └── reports/          # Reporte descargable de una captura
    ├── shared/
    │   ├── config/env.ts     # Variables VITE_* validadas
    │   ├── auth/             # token-store, auth-service, AuthProvider, useAuth, RequireAuth
    │   ├── api/
    │   │   ├── clients.ts    # authApi y crudApi (openapi-fetch) + Bearer
    │   │   ├── errors.ts     # Errores de la API a mensajes en español
    │   │   └── generated/    # GENERADO por npm run api:generate — no editar
    │   └── styles/           # tokens.css, base.css, components.css
    ├── test/                 # setup.ts, msw/, fixtures/ (solo para tests)
    └── assets/               # Imágenes y assets importados por JS
```

El árbol completo hacia el que crece (`app/`, `features/`, `shared/domain`, `shared/ui`…) está en `docs/propuesta-web-independiente.md` §10 del proyecto VIRTUS.

## Convenciones y notas para devs

- **TypeScript:** componentes en `.tsx` y el resto en `.ts`. Exports e imports según [`IMPORTS.md`](IMPORTS.md) (alias `@/`, `export default` solo en `pages/`, `import type` para tipos).
- **Routing:** `react-router-dom` v7 con `createBrowserRouter` en `src/app/router.tsx`. `/` decide entre `/dashboard` y `/login` según la sesión; las rutas privadas (`/dashboard`, `/history`, `/profile`, `/reports/:id`) pasan por `RequireAuth`, que manda a `/login?next=<ruta>` si no hay sesión. Cualquier URL desconocida muestra `NotFoundPage` (404 real, sin redirección automática) con CTA a panel o login según haya sesión.
- **Antes de commitear:** `npm run lint`, `npm run check:imports`, `npm run typecheck` y `npm test`. Lint: reglas activas `react/rules-of-hooks` (error) y `react/only-export-components` (warn); ver `.oxlintrc.json`.
- **Build check:** `npm run build` (incluye la verificación de tipos) debe pasar antes de un PR.
- **Assets:** importar desde `src/assets/` (Vite resuelve y versiona el hash); los estáticos van en `public/`.
- **Producción es real:** los servicios de Render guardan datos de salud reales. Desde la web y desde los scripts, solo lecturas mientras no haya una cuenta de prueba acordada.
- <a id="typescript"></a>**TypeScript:** `strict`, con `noUncheckedIndexedAccess` y `verbatimModuleSyntax` (ADR 0003 del proyecto). Se usa la serie 6 de TypeScript y no la 7 (reescrita en Go), porque los generadores de cliente OpenAPI dependen de la API de JavaScript del compilador. El alias `@/` se define en dos sitios que deben coincidir: `paths` en `tsconfig.app.json` y `resolve.alias` en `vite.config.ts`.

## Relación con la app Flutter

`HeartSense-Web` es la cara web de **PPG Capture Platform**:

- **Flutter (app):** adquisición de señal PPG desde el reloj, visualización en dispositivo, exportación; arquitectura por capas (UI / orquestación de captura / dominio de señal / persistencia).
- **Web (este repo):** consulta los datos ya persistidos en el backend y genera reportes descargables para el cardiólogo. No realiza captura ni habla con el reloj.

Flujo de datos: **smartwatch → app Flutter → MS-PPG → MS-CRUD → web**. La web y la app comparten MS-Auth y MS-CRUD.
