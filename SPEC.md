# SPEC de HeartSense Web

Especificación única de cómo se programa en este repo. **Vale para personas y para asistentes de IA** (Claude Code, Copilot, Cursor, Codex…).

- Si vas a trabajar con IA, dale este archivo como contexto al empezar cada sesión o tarea.
- Si este documento choca con otro del repo, **manda este**, salvo en el detalle de cada tema: imports (`IMPORTS.md`), estilos (`ESTILOS.md`), cliente de la API (`API.md`), tests (`PRUEBAS.md`) y endpoints (`PETICIONES.md`).
- Las palabras **DEBE** y **NO DEBE** marcan reglas obligatorias. **DEBERÍA** marca la opción por defecto: si te apartas de ella, explica el motivo en el PR.

---

## 0. Antes de escribir código

Lee primero lo que corresponde a la tarea:

| Si la tarea… | Lee antes |
|---|---|
| Crea o mueve archivos, o importa algo | `IMPORTS.md` (capas y "dónde va cada cosa") |
| Llama a MS-Auth o MS-CRUD | `API.md` y la sección del endpoint en `PETICIONES.md` |
| Tiene interfaz visual | `ESTILOS.md` (tokens, contraste, componentes) |
| Porta una pantalla de la app | El archivo Dart de origen en `HeartSense-Frontend/lib/` (§9 de este SPEC) |
| Añade o cambia tests | `PRUEBAS.md` |
| Toca la configuración, las dependencias o la CI | §4 y §15 de este SPEC |

---

## 1. Qué es la web y qué no

HeartSense Web es un **sitio estático en React**. Es un cliente más de dos servicios que ya existen:

- **MS-Auth:** cuenta, login y JWT.
- **MS-CRUD:** historial, mediciones, catálogos y perfil.

Muestra los datos que la app Flutter ya capturó y guardó.

```
smartwatch → app Flutter → MS-PPG → MS-CRUD ← web (este repo)
                                  MS-Auth ← web
```

**La web hace:**
- Login, registro y refresh de la sesión.
- Historial por ventana y por captura, con detalle, gráfica de la señal y borrado.
- Reporte PDF.
- Panel "en vivo" por polling.
- Tendencias, perfil y contenido educativo.
- Notificación de FA en el navegador.

**La web NO hace, y no debe intentarlo:**
- Capturar señal ni hablar con el reloj (BLE o Data Layer).
- Configurar mediciones automáticas ni emparejar relojes.
- Enviar señal a MS-PPG.
- Mostrar la onda mientras se mide.

Todo eso se queda en la app Flutter.

---

## 2. Decisiones ya tomadas (no se reabren en una tarea)

| Tema | Decisión | Qué queda descartado |
|---|---|---|
| Framework | **React** (Vite + React Router). Es una decisión fija | Angular, Vue, Svelte, Flutter Web u otro framework |
| Relación con el backend | La web es **independiente**: consume MS-Auth y MS-CRUD **tal como están**. El único cambio de backend aceptado es CORS en MS-CRUD | Endpoints nuevos, Supabase Realtime, triggers, BFF propio |
| App Flutter | **Convive sin cambios** y sigue siendo la única que captura | Reescribirla o modificarla desde este trabajo |
| Repositorio | `HelberthGM/HeartSense-Web` es el repo único de la web | Monorepo o subcarpeta en `HeartSense-Frontend` |
| Lenguaje | **TypeScript 6 `strict`** (no la serie 7, porque el generador del cliente usa la API JS del compilador) | JavaScript |
| Cliente de la API | **`openapi-typescript` + `openapi-fetch`**, generado del `/openapi.json` de cada servicio | Orval, `@hey-api/openapi-ts`, clientes escritos a mano |
| Tiempo real | **Polling** de `/history/` cada 15 s con la pestaña visible | WebSockets, SSE, Supabase Realtime |
| Contratos | La web **consume** el OpenAPI y no lo modifica | Contratos compartidos o versionados desde la web |
| Lint | OxLint + `npm run check:imports` (script propio) | ESLint |

Cambiar cualquiera de estas decisiones exige una propuesta escrita (un ADR) aprobada por el equipo **antes** de escribir código. No se hace "de paso" dentro de otra tarea.

---

## 3. Reglas no negociables

1. **NO DEBE** accederse a Supabase desde la web, ni instalarse `supabase-js`.
2. **NO DEBEN** escribirse a mano tipos ni clientes de la API. Se generan con `npm run api:generate`, y `src/shared/api/generated/` **no se edita**.
3. **Una feature NO DEBE importar de otra feature.** Lo común sube a `shared/`, y para ir a otra feature se navega por URL.
4. **Tokens:** el access vive **en memoria** y el refresh en **`sessionStorage`**. **Nunca en `localStorage`**, ni en cookies escritas desde JS, ni en logs.
5. **NO DEBEN** modificarse MS-Auth, MS-CRUD, MS-PPG, la app Flutter ni el esquema de la base de datos desde este trabajo.
6. **Producción es real:** Render + Supabase guardan **datos de salud de personas reales**. Por eso:
   - Desde la web, los scripts o los tests contra producción, **solo lecturas**.
   - No se registran usuarios, no se borran sesiones y no se escribe nada sin una cuenta de prueba acordada con el equipo.
   - Nunca se copian datos reales a fixtures, capturas de pantalla, issues o prompts de IA sin anonimizarlos.
7. **NO DEBEN** escribirse en el código nombres de métricas, relojes o niveles de severidad (`"Heart Rate"`, `"PineTime"`…). Se leen de `/metric-types`, `/wearable-models` y `/severity-levels`, y se buscan por nombre del catálogo con alias (§9).
8. **NO DEBEN** escribirse colores hexadecimales ni familias tipográficas fuera de los tokens de `ESTILOS.md`. La única fuente es **Inter**.
9. **`import.meta.env` solo se lee en `src/shared/config/env.ts`.** Las variables `VITE_*` llegan al navegador, así que **nunca contienen secretos**.
10. **Ningún test sale a la red real.** MSW falla ante cualquier petición sin handler.
11. **Una tarea está terminada solo cuando pasan** `lint`, `check:imports`, `typecheck`, `test` y `build` (§15).

---

## 4. Stack

| Capa | Herramienta | Estado |
|---|---|---|
| Base | React 19, Vite 8, TypeScript ~6.0 `strict` (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`) | Instalado |
| Rutas | React Router 7 (`react-router-dom`) | Instalado |
| Cliente HTTP | `openapi-fetch` ~0.17 + tipos de `openapi-typescript` ~7.13 | Instalado |
| Validación | Zod 4 (variables de entorno y formularios) | Instalado |
| Tests | Vitest 5, jsdom, Testing Library, MSW 2 | Instalado |
| Lint | OxLint (plugins `react`, `typescript`, `oxc`) | Instalado |
| Peticiones, caché y polling | Hooks propios `use-*.ts` sobre `openapi-fetch` (§6.5). **No se usa TanStack Query** (decisión del equipo, 04-nov-2026) | Vigente |
| Formularios | React Hook Form + Zod | Previsto (F1) |
| Gráfica de la señal | uPlot | Previsto (F1) |
| PDF | pdfmake con Inter embebida | Previsto (F2) |

**Reglas sobre dependencias:**
- Se instala solo lo de esta tabla. **Añadir otra dependencia se justifica en el PR**, y se prefiere lo que ya está instalado.
- No se añade otra librería para algo que la tabla ya cubre: ni Axios, ni Redux, ni Chart.js, ni Tailwind.
- `openapi-fetch` y `openapi-typescript` se fijan a la minor (`~`).
- `package.json` tiene un `overrides` para que `openapi-typescript` use TypeScript 6. **No se quita** mientras el generador no declare soporte para TS 6.
- Siempre se commitea el `package-lock.json`. En la CI se usa `npm ci`.

---

## 5. Estructura y capas

El detalle completo está en `IMPORTS.md`. Esto es el resumen:

```
src/
├── main.tsx
├── app/        # raíz de composición: router, layout, proveedores. ÚNICO que importa features
├── shared/
│   ├── config/ # env.ts (Zod)
│   ├── api/    # clients.ts, generated/ (no editar), errors.ts, queries/ (hooks use-*.ts compartidos)
│   ├── auth/   # token-store, AuthProvider, use-auth, RequireAuth
│   ├── domain/ # lógica PURA portada de Dart: sin React, sin fetch, sin navegador
│   ├── lib/    # utilidades del navegador (notificaciones, visibilidad)
│   ├── ui/     # componentes visuales comunes; NO hacen peticiones
│   └── styles/ # tokens.css, global.css
├── features/   # auth · live · history · reports · trends · profile · education
│   └── <feature>/
│       ├── index.ts        # SOLO exporta sus rutas (p. ej. historyRoutes)
│       ├── pages/          # una página por ruta, con export default (lazy)
│       ├── components/     # componentes propios de la feature
│       └── use-*.ts        # hooks propios de la feature
└── test/       # setup, msw/, fixtures/ — solo lo importan los tests
```

- `app/` importa `features/*` (solo su `index.ts`) y `shared/*`.
- `features/X/` importa `shared/*` y sus propios archivos. **Nunca** `app/` ni `features/Y/`.
- Dentro de `shared/` cada módulo solo importa lo permitido por la tabla de `IMPORTS.md` §2. Por ejemplo, `domain/` no importa nada fuera de `domain/`.
- **Dónde va cada cosa:** usa la lista de `IMPORTS.md` §3 y quédate con la primera respuesta que sea "sí". Si algo empieza en una feature y luego lo necesita otra, **se mueve a `shared/`**. Nunca se copia.
- **Añadir una feature** cuesta una línea en `app/router.tsx` y otra en `app/navigation.ts`. Hay un ejemplo en `IMPORTS.md` §11.

---

## 6. Convenciones de código

### 6.1 Nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Archivos en general | `kebab-case.ts` | `use-health-record.ts`, `by-period.ts` |
| Componentes React | `PascalCase.tsx` | `CaptureList.tsx` |
| Páginas | `PascalCase` terminado en `Page.tsx`, dentro de `pages/` | `HistoryPage.tsx` |
| Hooks | El archivo `use-algo.ts` exporta `useAlgo` | `use-history.ts` → `useHistory` |
| Tests | Junto al archivo, `*.test.ts(x)` | `captures.test.ts` |
| Rutas exportadas por una feature | `<feature>Routes` | `historyRoutes` |
| Tipos e interfaces | `PascalCase`, sin prefijo `I` | `Capture`, `WindowResult` |
| Constantes de módulo | `UPPER_SNAKE_CASE` solo si son valores fijos | `MAX_SIGNAL_POINTS` |

Los identificadores van **en inglés** (`capture`, `window`, `heartRate`). Los textos que ve el usuario, los comentarios y la documentación van **en español**.

### 6.2 TypeScript

- `strict` sin excepciones. **NO DEBEN** usarse `any`, `// @ts-ignore` ni `// @ts-expect-error` sin un comentario que explique el motivo. Para algo desconocido se usa `unknown` y se valida.
- Los tipos se importan con `import type`. Fuera de `shared/api/`, `generated/` solo se importa con `import type`.
- Con `noUncheckedIndexedAccess`, `array[i]` puede ser `undefined`: se comprueba, no se fuerza con `!`.
- Se prefieren uniones discriminadas y tipos explícitos en las funciones exportadas.
- Las páginas y los componentes trabajan con **tipos de dominio** (`shared/domain/types.ts`), nunca con la respuesta cruda de la API. La conversión se hace **una sola vez**, en `shared/api/` o `shared/domain/`.

### 6.3 Imports y exports

- Entre carpetas distintas se usa el alias `@/` (apunta a `src/`). Dentro de la misma feature o módulo, una ruta relativa. **Nunca `../../`**.
- **`export default` solo en `pages/`**. Todo lo demás usa exports con nombre.
- `shared/` se importa **por archivo concreto**, sin barrels (`index.ts` que reexporten todo).
- El orden de los imports, separado por líneas en blanco, es: paquetes externos, luego `@/`, luego rutas relativas.
- No se permiten imports circulares.

### 6.4 React

- Solo componentes funcionales y hooks. Se cumplen las reglas de los hooks (el lint las comprueba).
- Un componente por archivo.
- **Los componentes de `shared/ui/` no hacen peticiones:** reciben los datos por props.
- Las peticiones se hacen en hooks: en `shared/api/queries/` si las usan varias features, o en un `use-*.ts` de la feature.
- Toda vista con datos remotos DEBE manejar cuatro estados: cargando, error (incluido el cold start), vacío y con datos.
- Las rutas privadas se envuelven en `RequireAuth`.
- La navegación entre features se hace con `<Link to="/reports/12">`, no con imports.
- **Accesibilidad:**
  - HTML semántico y un solo `<h1>` por página.
  - Cada `input` tiene su `label`.
  - Los botones son `<button>`, no `<div>` con `onClick`.
  - El foco es visible.
  - El área táctil mínima es de 44 px.
  - El contraste cumple WCAG AA (`ESTILOS.md` §3.3).

### 6.5 Estado

- **El estado del servidor se maneja con hooks propios (`use-*.ts`), no con TanStack Query** ni otra librería de caché (decisión del equipo, 04-nov-2026). No se instala TanStack Query, SWR ni similares sin cambiar antes esta regla.
- **Dónde va el hook:** en `shared/api/queries/` si lo usan varias features; si lo usa una sola, en un `use-*.ts` dentro de esa feature (por ejemplo, `features/auth/use-locations.ts`).
- **Forma de un hook de datos:**
  - Llama solo a `authApi` o `crudApi`, dentro de un `useEffect`.
  - Devuelve `{ data, loading, error, reload }`. `error` es un mensaje ya traducido con `apiErrorMessage()` de `shared/api/errors.ts`, nunca el JSON del backend.
  - Ignora las respuestas que llegan tarde: usa una bandera `active` o un `AbortController` en la limpieza del efecto, para que una respuesta vieja no pise a una nueva ni actualice un componente desmontado.
  - Convierte la respuesta cruda al tipo de dominio antes de devolverla (§6.2): el componente no ve el tipo generado.
- **Caché:** no hay caché global. Si dos componentes de la misma página necesitan el mismo dato, la página llama al hook una vez y pasa el dato por props.
- El estado del servidor no se copia a un store global.
- El estado de sesión vive en `AuthProvider` / `use-auth`.
- El estado local de la interfaz vive en `useState` o `useReducer` dentro del componente.
- No se añade Redux, Zustand ni otro store global sin justificarlo en el PR.

### 6.6 Errores

- `openapi-fetch` **no lanza excepciones** por errores HTTP. Cada llamada devuelve `{ data, error, response }`, y siempre se comprueba `error` antes de usar `data`.
- Los errores se normalizan en `shared/api/errors.ts` (F1) en un tipo común: red, cold start, 401, 422 y genérico. La interfaz muestra mensajes en español, nunca el JSON del backend.
- No se hace `console.log` de tokens, respuestas con datos de salud ni datos personales. En el código que se entrega no quedan `console.log` de depuración.

### 6.7 Formularios

- React Hook Form + un esquema Zod en `features/<feature>/schemas.ts`.
- La validación del cliente refleja la del backend (`RegisterRequest`, `LoginRequest` en el OpenAPI), pero el 422 del servidor también se muestra campo por campo.

---

## 7. Cliente de la API

El detalle está en `API.md`. Las reglas:

- Se usan solo `authApi` y `crudApi` de `@/shared/api/clients`. **No se llama a `fetch` directamente** contra los servicios.
- **La URL base nunca se escribe en el código.** `clients.ts` la toma de `env.ts`, que la lee de `VITE_AUTH_URL` y `VITE_CRUD_URL`. En el código solo va la ruta.
- Forma de una petición. El token lo añade el middleware y TypeScript valida la ruta, los parámetros y el body contra el OpenAPI:

  ```ts
  import { crudApi } from '@/shared/api/clients';

  const { data, error } = await crudApi.GET('/history/', {
    params: { query: { limit: 10, offset: 0, include_samples: false } },
  });
  if (error) {
    // normalizar con shared/api/errors.ts y mostrar un mensaje en español
  }

  await crudApi.DELETE('/monitoring_sessions/{id_session}', {
    params: { path: { id_session } },
  });
  ```

- **Dónde va la llamada:** en un hook de `shared/api/queries/` si la usan varias features. Si la usa una sola, en un `use-*.ts` de esa feature. Nunca en `shared/ui/` ni dentro del JSX de un componente.
- **La web no maneja señal PPG.** MS-PPG no tiene cliente, y las rutas `/ppg_samples/*` de MS-CRUD se excluyen del cliente generado (`scripts/pull-openapi.mjs`). Si una ruta no está en el cliente, no se usa: no se llama con `fetch` ni se tipa a mano. La señal de una sesión se lee con `GET /history/?include_samples=true`.
- **Las rutas se escriben igual que en el OpenAPI**, con su barra final y sus mayúsculas: `/history/`, `/Measurements/`, `/App_users/`. Sin la barra final, FastAPI responde con un 307 que rompe el CORS.
- En `GET /history/` se pide siempre **`include_samples: false`** y un `limit` pequeño, salvo en el detalle de una captura. Por defecto trae 250 muestras por sesión.
- La web DEBE paginar con `limit` y `offset`; no se pide todo de una vez.
- `measurement.value` llega como **`string | null`**: se convierte a número en `shared/domain/`, con tests.
- Las respuestas 2xx sin esquema (los `DELETE`, `GET /` y `GET /clinical_validation/records`) devuelven `data` como `unknown` o vacío. Si hace falta, se tipan a mano **solo en `shared/api/`**.
- **Cuando el backend cambia:** `npm run api:pull` → `git diff openapi/` → `npm run api:generate` → `npm run typecheck`. La spec y lo generado se commitean juntos. La CI falla si no coinciden.
- **URLs base:**
  - En desarrollo se usa el proxy de Vite: `/api/auth` y `/api/crud` → Render. Así el desarrollo no depende de la configuración de CORS de cada servicio, que controla el equipo del backend y puede cambiar.
  - En producción, `.env.production` apunta directo a Render.
  - Para usar un backend local se definen `AUTH_PROXY_TARGET` y `CRUD_PROXY_TARGET` en `.env.local`.

---

## 8. Sesión y autenticación

- **Login:** `POST /auth/login`. La respuesta `{ access_token, refresh_token }` se guarda con `setTokens()` de `shared/auth/token-store.ts`. Es el único sitio que toca los tokens.
- El middleware de `clients.ts` añade `Authorization: Bearer <access>`. Los componentes no arman headers.
- **Ante un 401** (F1): se hace **un solo** `POST /auth/refresh` (compartido si hay varias peticiones en paralelo), se guarda el access nuevo y se reintenta la petición **una vez**. Si vuelve a fallar, `clearTokens()` y se redirige al login.
- El access dura 60 min y el refresh 30 días. Al cerrar la pestaña se pierde la sesión (`sessionStorage`), y eso es aceptado.
- El JWT no se decodifica para tomar decisiones de seguridad. El usuario actual se obtiene de `GET /auth/me`.

---

## 9. Reglas de negocio y paridad con la app

Antes de portar una pantalla, **lee el Dart de origen** en `HeartSense-Frontend/lib/` y conserva su comportamiento. Toda esta lógica va en `shared/domain/`, como **funciones puras con tests**. Cuando se pueda, los tests comparan contra resultados reales de la app, anonimizados.

| # | Regla | Origen en la app |
|---|---|---|
| 1 | **Historial por ventana (paridad):** cada `monitoring_session` (una ventana de 10 s) es una entrada. La web conserva esta vista para comparar con la app | `features/history/data/ppg_history_remote_service.dart:71-134` |
| 2 | **Agrupar en capturas es una mejora NUEVA, no paridad.** La app no agrupa: una captura de 90 s son hasta 9 entradas. Criterio propuesto: mismo `id_wearable` y ≤ 15 s entre ventanas consecutivas. Se documenta como divergencia aceptada | — |
| 3 | **Agregación de una captura:** BPM, HRV y SpO2 promediados; FA si **alguna** ventana tiene FA; confianza | `features/ppg_capture/api/ms_ppg_service.dart`, `features/ppg_capture/ui/results_page.dart` |
| 4 | **Métricas por nombre del catálogo con alias:** `heart rate`/`bpm`, `oxygen saturation`/`spo2`/`sp02`, `af detected`, `af confidence`, `tachycardia detected`. HRV se busca por `id_metric_type == 3` y luego por alias, y se convierte de **segundos a ms** | `features/history/data/ppg_history_remote_service.dart:88-99,117` |
| 5 | **Etiqueta de ritmo**, por prioridad: "Fibrilacion auricular detectada" > "Taquicardia detectada" > "Ritmo sinusal normal" (si hubo inferencia de FA) > "Analisis AF no disponible" | `features/history/data/ppg_history_remote_service.dart:118-124` |
| 6 | **SpO2:** se normaliza como en `MsPpgService.normalizeSpo2Percentage` y **no se muestra si el reloj es PineTime** | `features/history/ui/ppg_report_page.dart:13` |
| 7 | **Fechas:** se usa `created_at` (si falta, `date_time`), se interpreta **en UTC** y se muestra en hora local | `features/history/data/ppg_history_remote_service.dart:72-75` |
| 8 | **Señal para mostrar:** `detrendPpgSignalForDisplay` (máximo 260 puntos) y `detectSystolicPeaks` | `features/history/domain/ppg_signal_utils.dart` |
| 9 | **Umbrales del reporte:** BPM > 100 → "Elevada"; HRV > 50 → "Elevada"; si no, "Normal" | `features/history/ui/ppg_report_page.dart:60-70` |
| 10 | **Textos** de resultados, alertas y contenido educativo: se copian de la app | Pantallas correspondientes |

- El reporte de la app es **por ventana**. Un reporte por captura es nuevo y su resumen se define y se documenta.
- El PDF de la web DEBE embeber Inter. La app usa la fuente por defecto del paquete `pdf`: es un bug y no se replica.
- Si la web se aparta a propósito de la app, se escribe en el PR y en un comentario junto a la función.

---

## 10. "En vivo" por polling

- `GET /history/?limit=10&include_samples=false` cada `env.pollIntervalMs` (15 s; mínimo 5 s), **solo con la pestaña visible**. Se hace con un hook propio que usa `setInterval` y se pausa con `document.visibilityState` (evento `visibilitychange`), con la utilidad de visibilidad en `shared/lib/`. No se usa TanStack Query.
- Al volver a la pestaña se consulta una vez.
- Los `id_session` nuevos se agrupan en una captura (§9, regla 2). Si siguen llegando ventanas, se muestra "medición en proceso".
- Si una ventana nueva trae una alerta de FA, se lanza una notificación del navegador, solo con permiso del usuario.
- **NO DEBE** hacerse polling más rápido ni con `limit` grande.

---

## 11. Cold start

Render duerme los servicios gratuitos, y la primera petición puede tardar **hasta ~2 minutos**.

- Al abrir la web se hace un ping a `/` de los dos servicios y se muestra el aviso "despertando servicios" (`WakeUpBanner`), con reintentos con espera de hasta ~120 s.
- Un timeout o un 502 de Render durante el arranque **no** es "servicio caído": se reintenta antes de mostrar un error.
- El proxy de Vite espera 130 s y `api:pull` 150 s. No se bajan esos valores.

---

## 12. Estilos

Todo está en `ESTILOS.md`. Resumen:
- Única fuente: **Inter**, con `letter-spacing: 0`.
- Colores solo con **tokens semánticos** (`--hs-color-primary`, no `--hs-rose-400`, y nunca un hex), definidos en `shared/styles/tokens.css`.
- El texto sobre el botón rosa es oscuro (`--hs-color-on-primary`), **nunca blanco**.
- Estados solo con los 4 tokens consolidados: success, warning, error e info.
- Los assets de marca no se tiñen, ni con `filter` ni con `currentColor`.
- Los valores marcados `⚠️ PROVISIONAL` en `ESTILOS.md` se usan, pero no se inventan otros.
- Por ahora, solo tema claro.

---

## 13. Tests

El detalle está en `PRUEBAS.md`.

- **Qué DEBE tener test:**
  - Toda función de `shared/domain/`, con casos de paridad con la app.
  - Todo hook o cliente que transforme datos de la API.
  - Toda regla de sesión (tokens, refresh).
  - Los componentes con lógica (filtros, estados vacío/error).
- Tests con Vitest + Testing Library. Se consulta el DOM como lo haría el usuario: `getByRole` o `getByLabelText` antes que `getByTestId`.
- La API se simula con **MSW** (`src/test/msw/`). Un test cambia una respuesta con `server.use(...)`, no con mocks de `fetch`.
- Las fixtures se tipan con los esquemas generados, para que una que no cumple el contrato no compile. **Sin datos reales sin anonimizar.**
- `src/test/` solo se importa desde tests.
- **Prueba de humo** contra producción, solo de lectura: `npm run dev` y luego `npm run smoke`. Con cuenta se usa `SMOKE_EMAIL` y `SMOKE_PASSWORD` de una **cuenta de prueba**, nunca la de un paciente.

---

## 14. Variables de entorno

| Variable | Desarrollo | Producción | Dónde se lee |
|---|---|---|---|
| `VITE_AUTH_URL` | `/api/auth` | URL de MS-Auth en Render | `shared/config/env.ts` |
| `VITE_CRUD_URL` | `/api/crud` | URL de MS-CRUD en Render | `shared/config/env.ts` |
| `VITE_POLL_INTERVAL_MS` | `15000` | `15000` | `shared/config/env.ts` |
| `AUTH_PROXY_TARGET`, `CRUD_PROXY_TARGET` | Render (por defecto) | — | `vite.config.ts` |

- Una variable nueva se añade a `env.ts` (con su esquema Zod y su valor por defecto), a `.env.example` y a la tabla de variables del `README.md`.
- `.env`, `.env.local` y `*.local` **nunca se commitean**. `.env.production` sí, porque solo tiene URLs públicas.

---

## 15. Flujo de trabajo

### 15.1 Ramas, commits y PR

- No se hace push directo a `main`. Se trabaja en una rama y se abre un PR hacia `main`.
- Las ramas se nombran por fase y tema: `f1/login`, `f1/historial-capturas`, `f2/reporte-pdf`, `docs/…`, `fix/…`.
- Los commits van en español, con prefijo de tipo (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`), son breves y en imperativo. Por ejemplo: `feat: agrega la lista de capturas del historial`.
- Un PR es una tarea: no se mezclan refactors o cambios de formato ajenos a ella.
- Si un PR porta una pantalla, la descripción enlaza el Dart de origen y dice qué es paridad y qué es nuevo.

### 15.2 Definición de terminado

Una tarea está terminada cuando:

- [ ] Pasa todo esto en local (es lo mismo que corre la CI):
  ```bash
  npm run lint && npm run check:imports && npm run api:generate && git diff --exit-code -- src/shared/api/generated && npm run typecheck && npm test && npm run build
  ```
- [ ] Tiene tests de la lógica nueva (§13).
- [ ] Cumple lo que el script no puede revisar (`IMPORTS.md` §12):
  - el código está en la carpeta correcta;
  - los componentes reciben tipos de dominio;
  - no hay hex sueltos;
  - `export default` solo aparece en `pages/`.
- [ ] Las vistas manejan los estados de carga, error, vacío y datos.
- [ ] No hay `console.log` de depuración, tokens en almacenamiento persistente ni datos reales.
- [ ] Si cambió algo que otros deben saber (una variable, un script, una regla o un endpoint usado), está actualizado el documento correspondiente: `README.md`, `API.md`, `PRUEBAS.md`, `IMPORTS.md`, `ESTILOS.md` o este SPEC.

---

## 16. Fases

| Fase | Entregable | Terminado cuando |
|---|---|---|
| **F0** (hecha) | Repo, TypeScript, lint, cliente generado, proxy, variables, tests y CI | El cliente se regenera con un comando y el proxy llega a los servicios reales |
| **F1 (MVP)** | Base de la sesión (`errors.ts`, refresh ante 401, `AuthProvider`, `RequireAuth`, `app/` con router), login y registro, historial por ventana y por captura, detalle con gráfica, borrado, aviso de cold start | Un usuario real ve en la web el mismo historial que en la app |
| **F2** | Panel en vivo, PDF, tendencias, perfil, educación, notificación de FA | Una captura hecha con la app aparece en la web unos segundos después, como una sola captura y con los mismos valores |
| **F3** (opcional) | Lo que exige cambiar el backend: Realtime, endpoint de tendencias, cookie `HttpOnly` | Solo con una propuesta aprobada por el equipo |

**Pendientes fuera del código:**
- Elegir el hosting (Render Static Site, Vercel o Netlify).
- Confirmar que MS-Auth y MS-CRUD aceptan el dominio de la web por CORS. Hoy aceptan cualquier origen; si se restringe, el dominio debe agregarse a `CORS_ORIGINS` (MS-CRUD) y `FRONTEND_URL` (MS-Auth) en Render.

---

## 17. Si una regla te bloquea

No la rompas ni la rodees. Hazlo en este orden:

1. Revisa si el código está en el lugar equivocado. Normalmente la solución es mover algo a `shared/`.
2. Si sigue sin encajar, explica el caso en el PR o en el grupo y **pregunta antes de seguir**.
3. Las excepciones que se acuerden se escriben en este SPEC (o en `IMPORTS.md`), para que valgan para todos.

---

## 18. Instrucciones para asistentes de IA

Si eres un asistente de IA trabajando en este repo:

1. **Lee este SPEC completo** antes de proponer o escribir código, y los documentos de la §0 que correspondan a la tarea.
2. **Verifica en el código antes de afirmar.** Si un dato del OpenAPI, de un endpoint o del Dart de origen importa, búscalo en `openapi/*.json`, `PETICIONES.md` o `HeartSense-Frontend/lib/`. No lo supongas.
3. **No reabras las decisiones de la §2.** No propongas otro framework, otro generador de cliente, acceso a Supabase ni cambios en el backend. Si crees que hace falta, dilo como observación y no lo implementes.
4. **No ejecutes nada que escriba en producción:** registro, borrado o `POST`/`PUT`/`DELETE` contra Render. No pidas ni manejes credenciales reales. La prueba con cuenta la ejecuta una persona.
5. **No inventes:**
   - colores ni tipografías (solo los tokens de `ESTILOS.md`);
   - textos clínicos (se copian de la app);
   - endpoints o campos (solo los del OpenAPI);
   - dependencias (solo las de la §4).
6. **Respeta las capas** de la §5 y ejecuta `npm run check:imports` antes de dar algo por terminado.
7. **Escribe tests** junto con el código, sobre todo en `shared/domain/`.
8. **Al terminar, ejecuta la verificación de la §15.2** y di qué pasó. Si algo no se pudo verificar, dilo explícitamente.
9. **Haz cambios pequeños y enfocados.** No reformatees ni refactorices archivos ajenos a la tarea.
10. **No hagas commit, push ni cambios de rama** salvo que la persona lo pida.
11. Si la tarea es ambigua o choca con este SPEC, **pregunta** en lugar de elegir en silencio.
