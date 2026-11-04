# Reglas de imports

Reglas para importar y ubicar código dentro de `src/`. Valen para personas y para asistentes de IA.
Se verifican con `npm run check:imports` y en la revisión de cada PR.

## 1. Capas: quién puede importar a quién

| Desde | Puede importar | No puede importar |
|---|---|---|
| `app/` | `features/*` (solo su `index.ts`), `shared/*` | — |
| `features/X/` | `shared/*`, archivos de su propia feature | `app/`, `features/Y/` |
| `shared/` | `shared/*`, según la tabla de la §2 | `app/`, `features/*` |

- Si dos features necesitan el mismo código, ese código **sube a `shared/`**.
- Para llevar al usuario a otra feature se usa una **URL** (`<Link to="/reports/12">`), no un import.

## 2. Módulos de `shared/`

| Módulo | Contiene | Puede importar de `shared/` |
|---|---|---|
| `config/` | `env.ts`: lee y valida las variables `VITE_*` | nada |
| `domain/` | Lógica pura portada de Dart: tipos, capturas, agregación, señal, métricas, fechas | solo `domain/` |
| `api/` | Clientes, `generated/`, errores, hooks `use-*.ts` de `queries/` (sin TanStack Query, `SPEC.md` §6.5) | `config/`, `auth/`, `domain/` |
| `auth/` | `token-store`, `AuthProvider`, `use-auth`, `RequireAuth` | `api/`, `config/`, `lib/` |
| `lib/` | Utilidades del navegador: notificaciones, visibilidad de página | `config/` |
| `ui/` | Componentes visuales, gráficas, `WakeUpBanner` | `domain/`, `lib/`, `styles/` |
| `styles/` | `tokens.css`, `global.css` | nada |

- `domain/` no importa React ni ningún paquete de interfaz, y no hace `fetch`. Debe poder probarse sin navegador.
- `ui/` **no hace peticiones**: recibe los datos por props. Por ejemplo, `WakeUpBanner` recibe el estado de un hook de `api/queries/`.

## 3. Dónde va cada cosa

Responde en orden y quédate con la primera respuesta que sea "sí":

1. ¿Es una regla de negocio sin React ni red (agrupar, promediar, formatear una fecha)? → `shared/domain/`
2. ¿Llama a MS-Auth o MS-CRUD? → `shared/api/` (un hook en `queries/` si lo usan varias features; si no, un `use-*.ts` en la feature)
3. ¿Es un componente visual que sirve a más de una feature? → `shared/ui/`
4. ¿Es una utilidad del navegador (Notifications, Visibility, almacenamiento)? → `shared/lib/`
5. ¿Es una variable de entorno? → `shared/config/env.ts`
6. ¿Lo usa una sola feature? → dentro de esa feature (`pages/`, `components/` o un `use-*.ts`)

Si algo empezó en una feature y luego lo necesita otra, **se mueve a `shared/`**. Nunca se copia ni se importa entre features.

## 4. Cómo se escriben las rutas

- **Entre carpetas distintas**, alias `@/` (apunta a `src/`):
  `import { Button } from '@/shared/ui/components/Button';`
- **Dentro de la misma feature o del mismo módulo de `shared/`**, ruta relativa:
  `import { CaptureList } from '../components/CaptureList';`
- Nunca `../../`. Si hace falta subir dos niveles, usa `@/`.

## 5. Exports y API pública

- Una feature solo se importa por su `index.ts`, que **solo exporta sus rutas** (`historyRoutes`).
- Las **páginas** (`pages/*.tsx`) usan `export default`, porque el router las carga con `lazy(() => import(...))`.
- Todo lo demás usa **exports con nombre**. No se usa `export default` fuera de `pages/`.
- `shared/` se importa por **archivo concreto**. No hay `index.ts` que reexporte todo `shared/`.

## 6. Tipos

- Los tipos se importan con `import type`.
- `shared/api/generated/` no se edita: lo genera `npm run api:generate`. Fuera de `shared/api/` solo se importa con `import type`.
- Las páginas y los componentes trabajan con **tipos de dominio** (`Capture`, `WindowResult` de `shared/domain/types.ts`). La conversión de la respuesta cruda de la API al tipo de dominio se hace una vez, en `shared/api/` o en `shared/domain/`, nunca en un componente.

## 7. Variables de entorno, assets y estilos

- `import.meta.env` solo se lee en `shared/config/env.ts`. El resto del código importa `env` desde ahí.
- Los colores, la tipografía y los espaciados salen de los tokens de `shared/styles/tokens.css` (definidos en `ESTILOS.md`). No se escriben colores hexadecimales en los componentes.
- Las imágenes compartidas van en `src/assets/` y se importan con `@/assets/...`. Las que usa una sola feature pueden vivir dentro de ella.

## 8. Tests

- Cada test va junto al archivo que prueba (`captures.test.ts` al lado de `captures.ts`) y respeta las mismas reglas de capas.
- `src/test/` (MSW, fixtures, `setup.ts`) **solo se importa desde tests**. El código de producción nunca importa de `src/test/`.

## 9. Otras reglas

- No se usa `supabase-js` ni se accede a Supabase.
- No se permiten imports circulares.
- Orden dentro del archivo, separado por una línea en blanco: paquetes externos, luego `@/`, luego rutas relativas.

## 10. Si una regla te bloquea

No la rompas. Deja el código en el lugar correcto según la §3 (normalmente, mover algo a `shared/`). Si aun así no encaja, explica el caso en el PR y pregunta antes de seguir. Las excepciones se acuerdan y se escriben en este documento.

## 11. Ejemplo: crear una feature

```ts
// src/features/alerts/pages/AlertsPage.tsx
import { useHistory } from '@/shared/api/queries/use-history';   // ✅ shared por archivo
import type { Capture } from '@/shared/domain/types';             // ✅ import type
import { Card } from '@/shared/ui/components/Card';

import { AlertRow } from '../components/AlertRow';                // ✅ misma feature

export default function AlertsPage() { /* ... */ }                // ✅ página: export default
```

```ts
// src/features/alerts/index.ts
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const alertsRoutes: RouteObject[] = [
  { path: 'alerts', Component: lazy(() => import('./pages/AlertsPage')) },
];
```

```tsx
// src/app/router.tsx: única línea que se añade (y otra en navigation.ts)
import { alertsRoutes } from '@/features/alerts';                 // ✅ solo el index.ts
```

Errores típicos:

```ts
import ReportPage from '@/features/reports/pages/ReportPage';    // ❌ otra feature
import { router } from '@/app/router';                           // ❌ app/ desde una feature
import { Button } from '../../../shared/ui/components/Button';   // ❌ usa @/
import { historyFixture } from '@/test/fixtures/history';        // ❌ src/test/ desde producción
const url = import.meta.env.VITE_CRUD_URL;                       // ❌ usa shared/config/env.ts
```

## 12. Verificación

`npm run check:imports` (`scripts/check-imports.mjs`) revisa las reglas de las §1, §2 y §4–§8 que se pueden comprobar por texto, e indica archivo, línea y regla incumplida. Ejecútalo antes de abrir un PR.

Lo que el script no revisa queda para el PR:

- [ ] El código está en el lugar que indica la §3.
- [ ] Los componentes reciben tipos de dominio, no respuestas crudas de la API.
- [ ] No hay colores hexadecimales en componentes ni imports circulares.
- [ ] `export default` solo en `pages/`.

> El alias `@/` se configura en `vite.config.ts` (`resolve.alias`) y en `tsconfig.json` (`paths`) al migrar la plantilla a TypeScript (ADR 0003).
