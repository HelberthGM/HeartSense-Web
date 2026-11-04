# Cliente de la API

Cómo habla la web con **MS-Auth** y **MS-CRUD**. Vale para personas y para asistentes de IA.
Decisión: ADR 0004 del proyecto (`openapi-typescript` + `openapi-fetch`). Endpoints uno por uno: [`PETICIONES.md`](PETICIONES.md). Dónde va cada archivo: [`IMPORTS.md`](IMPORTS.md).

## 1. Regla principal

**Los tipos del cliente se generan del OpenAPI. No se escriben a mano.**

Cada servicio FastAPI publica su contrato en `<base>/openapi.json`. `openapi-typescript` lo convierte en tipos de TypeScript y `openapi-fetch` hace las peticiones con esos tipos. Si una ruta, un parámetro o un campo no existe en el contrato, el código no compila.

```
Render (/openapi.json)  ──api:pull──►  openapi/*.json  ──api:generate──►  src/shared/api/generated/*.ts
                                        (versionado)                       (versionado, no se edita)
```

## 2. Archivos

| Archivo | Qué es | ¿Se edita? |
|---|---|---|
| `openapi/ms-auth.json`, `openapi/ms-crud.json` | Copias del OpenAPI de producción | No: se actualizan con `npm run api:pull` |
| `src/shared/api/generated/ms-auth.ts`, `ms-crud.ts` | Tipos `paths` y `components` generados | **No**: se regeneran con `npm run api:generate` |
| `src/shared/api/clients.ts` | `authApi` y `crudApi` (instancias de `openapi-fetch`) y el middleware Bearer | Sí |
| `src/shared/config/env.ts` | Lee y valida `VITE_AUTH_URL`, `VITE_CRUD_URL` y `VITE_POLL_INTERVAL_MS` | Sí |
| `src/shared/auth/token-store.ts` | Access en memoria y refresh en `sessionStorage` | Sí |
| `scripts/pull-openapi.mjs` | Descarga las specs y reintenta mientras dura el cold start | Sí |

Las copias de `openapi/` se versionan por dos motivos: el build no depende de que Render esté despierto, y un `git diff openapi/` muestra exactamente qué cambió en el backend.

## 3. URLs base y proxy

| Entorno | `VITE_AUTH_URL` | `VITE_CRUD_URL` | Cómo llega al servicio |
|---|---|---|---|
| Desarrollo (`npm run dev`) y tests | `/api/auth` (por defecto) | `/api/crud` (por defecto) | Proxy de Vite → Render |
| Producción (`npm run build`, `.env.production`) | `https://ms-auth-as.onrender.com` | `https://ms-crud.onrender.com` | Directo, por CORS |

- **Por qué el proxy:** el desarrollo no depende de los orígenes que cada servicio acepte por CORS (el 26-oct-2026 aceptaban cualquiera; los despliegues anteriores rechazaban `localhost:5173`). Con el proxy, el navegador solo habla con Vite (mismo origen) y Vite reenvía la petición quitando el prefijo: `/api/auth/auth/login` llega a `https://ms-auth-as.onrender.com/auth/login`.
- **Cold start:** el proxy espera hasta 130 s, porque Render duerme los servicios gratuitos.
- **Backend local:** `AUTH_PROXY_TARGET` y `CRUD_PROXY_TARGET` en `.env.local` cambian el destino del proxy. No llevan prefijo `VITE_` y no llegan al navegador.
- `env.ts` convierte una ruta relativa en una URL absoluta con el origen de la página, porque `fetch` con un `Request` la necesita (también en Node, durante los tests).

## 4. Cómo se usa

```ts
import { authApi, crudApi } from '@/shared/api/clients';
import { setTokens } from '@/shared/auth/token-store';

const login = await authApi.POST('/auth/login', { body: { email, password } });
if (login.data) {
  setTokens({ accessToken: login.data.access_token, refreshToken: login.data.refresh_token });
}

const { data, error, response } = await crudApi.GET('/history/', {
  params: { query: { limit: 10, include_samples: false } },
});

await crudApi.DELETE('/monitoring_sessions/{id_session}', {
  params: { path: { id_session: 101 } },
});
```

- **Las rutas se escriben igual que en el OpenAPI,** con su barra final y sus mayúsculas: `/history/`, `/Measurements/`, `/App_users/`. Sin la barra final, FastAPI responde con una redirección 307, y eso puede romper el CORS.
- Cada llamada devuelve `{ data, error, response }`. `data` existe si la respuesta es 2xx y `error` si no lo es. `openapi-fetch` **no lanza excepciones** por errores HTTP: lo hace solo ante fallos de red.
- El middleware añade `Authorization: Bearer <access>` si hay sesión y la petición no trae ya ese header.
- **Dónde se llama:** desde `shared/api/` (hooks en `queries/` cuando los usan varias features) o desde un `use-*.ts` de una feature. Un componente nunca recibe la respuesta cruda: se convierte antes a un tipo de dominio (`IMPORTS.md` §6).
- **Tipos de un esquema:** `import type { components } from '@/shared/api/generated/ms-crud'`, y luego `components['schemas']['HistorySessionResponse']`. Fuera de `shared/api/`, solo con `import type`.

## 5. Avisos del contrato actual (verificados el 21-oct-2026)

| Aviso | Consecuencia en la web |
|---|---|
| `measurement.value` es `string \| null`, no un número | Se convierte en `shared/domain/`, con tests de paridad con la app |
| `GET /history/` tiene `include_samples=true` por defecto (250 muestras por sesión) | Pedir siempre `include_samples=false`, salvo en el detalle de una captura |
| Solo se documenta el 422. No aparecen 401, 403 ni 404 | Los errores se tratan de forma genérica (`shared/api/errors.ts`, F1) |
| Respuestas 2xx sin esquema (los `DELETE`, los `GET /` y `GET /clinical_validation/records`) | Su `data` es `unknown`/vacío: se tipan a mano en `shared/api` si hace falta |
| Los `operationId` son los de FastAPI por defecto (`get_history_history__get`) | No se usan: la llamada va por ruta |
| `HTTPValidationError` y `ValidationError` existen en las dos specs | Son idénticas; cada una vive en su propio archivo generado, así que no chocan |
| Las rutas `/ppg_samples/*` de MS-CRUD no están en el cliente | `scripts/pull-openapi.mjs` las quita al descargar la spec (26-oct-2026). La web no maneja señal: las muestras de una sesión se leen con `GET /history/?include_samples=true`. MS-PPG tampoco tiene cliente |

## 6. Cuando el backend cambia

```bash
npm run api:pull       # 1. descarga las specs de producción (espera al cold start)
git diff openapi/      # 2. revisa qué cambió en el contrato
npm run api:generate   # 3. regenera src/shared/api/generated/
npm run typecheck      # 4. TypeScript marca cada sitio que el cambio rompe
```

La CI ejecuta `api:generate` y falla si `generated/` no coincide con `openapi/`. Así se detecta una spec actualizada sin regenerar, o un archivo generado editado a mano.

## 7. TypeScript 6 y el `overrides`

`openapi-typescript` 7.13 declara `typescript ^5.x` como *peer*, y el proyecto usa TypeScript 6.0.3 (ADR 0003). Sin ayuda, `npm install` falla con `ERESOLVE`. `package.json` incluye:

```json
"overrides": { "openapi-typescript": { "typescript": "$typescript" } }
```

Así npm le pasa al generador el TypeScript del proyecto. Se verificó que la salida es idéntica byte a byte. El bloque se quita cuando `openapi-typescript` declare soporte para la serie 6. `openapi-fetch` (~0.17) y `openapi-typescript` (~7.13) quedan fijados a la minor, porque en 0.x una minor nueva puede romper la API.

## 8. Pendiente para la F1

- **Refresh único ante un 401** (WEB-07): middleware que llama una vez a `POST /auth/refresh`, guarda el access nuevo y reintenta. Si vuelve a fallar, cierra la sesión.
- **`errors.ts`:** normalizar los errores de red, de cold start, 401 y 422 en un tipo común para la interfaz.
- **`queries/`:** hooks propios `use-*.ts` compartidos entre features (`use-history`, `use-catalogs`). No se usa TanStack Query: la forma de los hooks está en `SPEC.md` §6.5.
