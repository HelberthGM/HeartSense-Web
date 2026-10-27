// Descarga el /openapi.json de producción de MS-Auth y MS-CRUD a openapi/ (ADR 0004).
// Uso: npm run api:pull   y luego   npm run api:generate
//
// Las copias se versionan: el build no depende de que Render esté despierto y un diff
// muestra si el backend cambió su contrato. Solo hace lecturas (GET).
// Variables opcionales: AUTH_API_URL y CRUD_API_URL (por defecto, producción).
//
// La web no maneja señal PPG: no consume MS-PPG ni escribe muestras. Por eso se quitan de
// la copia de MS-CRUD las rutas de EXCLUDED_PATH_PREFIXES y los esquemas que solo ellas
// usaban, y el cliente generado no las ofrece. Las muestras de una sesión se leen con
// GET /history/?include_samples=true.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'openapi');

const SERVICES = [
  {
    file: 'ms-auth.json',
    url: process.env.AUTH_API_URL ?? 'https://ms-auth-as.onrender.com',
    excludedPathPrefixes: [],
  },
  {
    file: 'ms-crud.json',
    url: process.env.CRUD_API_URL ?? 'https://ms-crud.onrender.com',
    excludedPathPrefixes: ['/ppg_samples'],
  },
];

// Render duerme los servicios gratuitos: el primer arranque puede tardar hasta ~120 s.
const TOTAL_TIMEOUT_MS = 150_000;
const ATTEMPT_TIMEOUT_MS = 60_000;
const RETRY_DELAY_MS = 10_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchSpec(baseUrl) {
  const url = `${baseUrl.replace(/\/$/, '')}/openapi.json`;
  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  let lastError;
  for (let attempt = 1; Date.now() < deadline; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const spec = await res.json();
      if (typeof spec.openapi !== 'string' || typeof spec.paths !== 'object') {
        throw new Error('la respuesta no es un documento OpenAPI');
      }
      return spec;
    } catch (error) {
      lastError = error;
      console.warn(`  intento ${attempt} a ${url} falló (${error.message}); reintentando…`);
      await sleep(RETRY_DELAY_MS);
    }
  }
  throw new Error(`no se pudo descargar ${url}: ${lastError?.message}`);
}

// Todos los nombres de esquema a los que llega un `$ref` dentro de `node`.
function collectRefs(node, found = new Set()) {
  if (Array.isArray(node)) node.forEach((item) => collectRefs(item, found));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === '$ref' && typeof value === 'string') {
        const match = value.match(/^#\/components\/schemas\/(.+)$/);
        if (match) found.add(match[1]);
      } else collectRefs(value, found);
    }
  }
  return found;
}

// Quita las rutas excluidas y luego los esquemas que ya nadie referencia.
function excludePaths(spec, prefixes) {
  const removed = Object.keys(spec.paths).filter((path) =>
    prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)),
  );
  removed.forEach((path) => delete spec.paths[path]);

  const schemas = spec.components?.schemas ?? {};
  const reachable = collectRefs(spec.paths);
  const pending = [...reachable];
  while (pending.length) {
    for (const name of collectRefs(schemas[pending.pop()])) {
      if (!reachable.has(name)) {
        reachable.add(name);
        pending.push(name);
      }
    }
  }
  const prunedSchemas = Object.keys(schemas).filter((name) => !reachable.has(name));
  prunedSchemas.forEach((name) => delete schemas[name]);
  return { removed, prunedSchemas };
}

mkdirSync(OUT_DIR, { recursive: true });

const results = await Promise.allSettled(
  SERVICES.map(async ({ file, url, excludedPathPrefixes }) => {
    const started = Date.now();
    const spec = await fetchSpec(url);
    const { removed, prunedSchemas } = excludePaths(spec, excludedPathPrefixes);
    if (removed.length) {
      console.log(
        `  ${file}: se excluyen ${removed.join(', ')} (y ${prunedSchemas.length} esquemas sin uso)`,
      );
    }
    // JSON con sangría estable para que los diffs entre versiones sean legibles.
    writeFileSync(join(OUT_DIR, file), `${JSON.stringify(spec, null, 2)}\n`);
    const ops = Object.values(spec.paths).reduce((n, item) => n + Object.keys(item).length, 0);
    console.log(
      `✔ ${file}: ${spec.info?.title} v${spec.info?.version}, ${ops} operaciones (${Date.now() - started} ms)`,
    );
  }),
);

const failed = results.filter((r) => r.status === 'rejected');
failed.forEach((r) => console.error(`✘ ${r.reason.message}`));
if (failed.length) process.exit(1);
console.log('Siguiente paso: npm run api:generate');
