# 📡 HeartSense Web (parte web de PPG Capture Platform)

Interfaz web de **PPG Capture Platform**, plataforma para adquisición, visualización y exportación de señal PPG desde relojes inteligentes (app Flutter).

**Importante:** esta parte web **no conecta directamente con los smartwatch**. Solo se comunica con el **backend de la plataforma**, donde ya están almacenados los datos capturados por la app Flutter. Sus funciones principales son:

- Visualizar la señal PPG y las sesiones registradas en el backend.
- **Descargar reportes** de los datos para mostrarlos al cardiólogo.

Esta parte web complementa a la app Flutter (arquitectura por capas con separación estricta entre UI, orquestación de captura, dominio de señal y persistencia), pensada para trazabilidad clínica/técnica de la señal.

**Objetivo del diseño:** facilitar el mantenimiento, la trazabilidad clínica/técnica de la señal y la extensión a nuevos dispositivos sin degradar la base existente.

## Stack y versiones

| Herramienta | Versión | Notas |
| --- | --- | --- |
| Node.js | >= 20 (probado con 22.22.2) | LTS recomendada |
| npm | 10.x (probado con 10.9.7) | |
| React | ^19.2 (instalado 19.3.0) | `react` + `react-dom` |
| React Router | ^7.18 | `react-router-dom` |
| Vite | ^8.3 (instalado 8.3.3) | `@vitejs/plugin-react` ^6 |
| TypeScript | ~6.0.3 | `strict`; ver [ADR 0003](#typescript) |
| OxLint | ^1.81 (instalado 1.87.0) | plugins `react`, `typescript` y `oxc` |
| Módulo JS | ESM (`"type": "module"`) | usar `import`/`export` |

Versiones exactas de dependencias: ver `package-lock.json`.

## Requisitos

- Node.js y npm instalados.
- (Opcional) Backend de la plataforma corriendo en `http://localhost:8080` para las llamadas a la API.

## Puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# editar VITE_API_URL si el backend corre en otro puerto/host

# 3. Levantar el dev server (HMR en http://localhost:5173)
npm run dev
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR |
| `npm run build` | Verifica tipos (`tsc -b`) y genera el build de producción en `dist/` |
| `npm run typecheck` | Verifica tipos sin compilar (`tsc -b`) |
| `npm run preview` | Sirve el build de producción localmente |
| `npm run lint` | Lint con OxLint |
| `npm run check:imports` | Verifica las reglas de [`IMPORTS.md`](IMPORTS.md) |

## Variables de entorno

Todas las variables deben prefijarse con `VITE_` para estar disponibles en el bundle.

| Variable | Ejemplo | Descripción |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | URL base del backend de la plataforma |

`.env` está en `.gitignore`: nunca se commitea. Usar `.env.example` como plantilla.

## Estructura del proyecto

```
.
├── index.html            # Punto de entrada HTML
├── vite.config.ts        # Configuración de Vite + plugin React + alias @/ → src/
├── tsconfig.json         # Referencias a tsconfig.app.json (src/) y tsconfig.node.json (vite.config.ts)
├── .oxlintrc.json        # Reglas de lint (react/rules-of-hooks, etc.)
├── .env.example          # Plantilla de variables de entorno
├── IMPORTS.md            # Reglas de imports y de ubicación del código
├── scripts/              # check-imports.mjs
├── public/               # Estáticos servidos en la raíz (favicon, icons.svg)
└── src/
    ├── main.tsx          # Bootstrap de React (StrictMode + createRoot)
    ├── App.tsx           # Componente raíz / rutas
    ├── App.css           # Estilos de App
    ├── index.css         # Estilos globales
    └── assets/           # Imágenes y assets importados por JS
```

## Convenciones y notas para devs

- **TypeScript:** componentes en `.tsx` y el resto en `.ts`. Exports e imports según [`IMPORTS.md`](IMPORTS.md) (alias `@/`, `export default` solo en `pages/`, `import type` para tipos).
- **Routing:** `react-router-dom` v7 (API declarativa/moderna). Si no se usan rutas todavía, el import ya está disponible en dependencias.
- **Antes de commitear:** `npm run typecheck`, `npm run lint` y `npm run check:imports`. Lint: Reglas activas: `react/rules-of-hooks` (error) y `react/only-export-components` (warn). Ver `.oxlintrc.json`.
- **Build check:** `npm run build` (incluye la verificación de tipos) debe pasar antes de un PR.
- **Assets:** importar desde `src/assets/` (Vite resuelve y versiona el hash); los estáticos van en `public/`.
- **CORS:** si el backend no acepta el origen del dev server (`http://localhost:5173`), habilitarlo en el backend o usar proxy en `vite.config.ts`.
- <a id="typescript"></a>**TypeScript:** `strict`, con `noUncheckedIndexedAccess` y `verbatimModuleSyntax` (ADR 0003 del proyecto). Se usa la serie 6 de TypeScript y no la 7 (reescrita en Go), porque los generadores de cliente OpenAPI dependen de la API de JavaScript del compilador. El alias `@/` se define en dos sitios que deben coincidir: `paths` en `tsconfig.app.json` y `resolve.alias` en `vite.config.ts`.

## Relación con la app Flutter

`HeartSense-Web` es la cara web de **PPG Capture Platform**:

- **Flutter (app):** adquisición de señal PPG desde el reloj, visualización en dispositivo, exportación; arquitectura por capas (UI / orquestación de captura / dominio de señal / persistencia).
- **Web (este repo):** consulta los datos ya persistidos en el backend y genera reportes descargables para el cardiólogo. No realiza captura ni habla con el reloj.

Flujo de datos: **smartwatch → app Flutter → backend → web**.

Ambas piezas comparten el backend referenciado por `VITE_API_URL`.
