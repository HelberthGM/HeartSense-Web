// Descarga el /openapi.json de producción de MS-Auth y MS-CRUD a openapi/ (ADR 0004).
// Uso: npm run api:pull   y luego   npm run api:generate
//
// Las copias se versionan: el build no depende de que Render esté despierto y un diff
// muestra si el backend cambió su contrato. Solo hace lecturas (GET).
// Variables opcionales: AUTH_API_URL y CRUD_API_URL (por defecto, producción).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'openapi');

const SERVICES = [
  {
    file: 'ms-auth.json',
    url: process.env.AUTH_API_URL ?? 'https://heartsense-authentication.onrender.com',
  },
  {
    file: 'ms-crud.json',
    url: process.env.CRUD_API_URL ?? 'https://ppg-monitoring-api-j9dr.onrender.com',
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

mkdirSync(OUT_DIR, { recursive: true });

const results = await Promise.allSettled(
  SERVICES.map(async ({ file, url }) => {
    const started = Date.now();
    const spec = await fetchSpec(url);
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
