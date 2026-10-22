// Prueba de humo de la F0: desde localhost:5173, a través del proxy de Vite, llega a
// MS-Auth y MS-CRUD reales. Requiere `npm run dev` corriendo en otra terminal.
//
//   npm run smoke
//     Sin credenciales: comprueba que el proxy alcanza ambos servicios. Solo hace lecturas
//     y un login con un email mal formado, que MS-Auth rechaza antes de tocar la BD (422).
//
//   SMOKE_EMAIL=... SMOKE_PASSWORD=... npm run smoke
//     Con una cuenta (de prueba, idealmente): hace login y GET /history/?limit=1 sin
//     muestras. No imprime datos de salud: solo códigos HTTP y cantidades.
//
// SMOKE_BASE cambia el origen (por defecto http://localhost:5173).
const BASE = (process.env.SMOKE_BASE ?? 'http://localhost:5173').replace(/\/$/, '');
const { SMOKE_EMAIL, SMOKE_PASSWORD } = process.env;

// Mismas cabeceras que pondría el navegador en una página servida por Vite.
const browserHeaders = { Origin: BASE, Accept: 'application/json' };

let failures = 0;
const check = (ok, label, detail) => {
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✘'} ${label}${detail ? `  (${detail})` : ''}`);
};

async function call(method, path, { body, token } = {}) {
  const started = Date.now();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...browserHeaders,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(140_000),
  });
  const json = await res.json().catch(() => undefined);
  return { status: res.status, json, ms: Date.now() - started };
}

console.log(`Prueba de humo contra ${BASE} (proxy de Vite → Render)\n`);

try {
  // 1. Salud de ambos servicios. El primero puede tardar por el cold start de Render.
  const [auth, crud] = await Promise.all([call('GET', '/api/auth/'), call('GET', '/api/crud/')]);
  check(auth.status === 200, 'MS-Auth responde por /api/auth/', `${auth.status}, ${auth.ms} ms`);
  check(crud.status === 200, 'MS-CRUD responde por /api/crud/', `${crud.status}, ${crud.ms} ms`);

  if (!SMOKE_EMAIL || !SMOKE_PASSWORD) {
    // 2a. Sin credenciales: rutas reales, sin efectos en la BD.
    const login = await call('POST', '/api/auth/auth/login', {
      body: { email: 'no-es-un-email', password: 'x' },
    });
    check(login.status === 422, 'POST /auth/login llega a MS-Auth (valida el body)', `${login.status}`);

    const history = await call('GET', '/api/crud/history/?limit=1&include_samples=false');
    check(
      history.status === 401 || history.status === 403,
      'GET /history/ llega a MS-CRUD y exige token',
      `${history.status}`,
    );
    console.log('\nPara probar el login y el historial reales: SMOKE_EMAIL=… SMOKE_PASSWORD=… npm run smoke');
  } else {
    // 2b. Con credenciales: el criterio de terminado de la F0.
    const login = await call('POST', '/api/auth/auth/login', {
      body: { email: SMOKE_EMAIL, password: SMOKE_PASSWORD },
    });
    const token = login.json?.access_token;
    check(login.status === 200 && typeof token === 'string', 'Login en MS-Auth', `${login.status}`);

    if (token) {
      const me = await call('GET', '/api/auth/auth/me', { token });
      check(me.status === 200, 'GET /auth/me con el token', `${me.status}`);

      const history = await call('GET', '/api/crud/history/?limit=1&include_samples=false', { token });
      const count = Array.isArray(history.json) ? history.json.length : 'no es una lista';
      check(history.status === 200, 'GET /history/ en MS-CRUD con el token', `${history.status}, ${count} sesión(es)`);
    }
  }
} catch (error) {
  check(false, 'No se pudo completar la prueba', `${error.message}; ¿está corriendo npm run dev?`);
}

console.log(failures ? `\n${failures} comprobación(es) fallaron` : '\nTodo en orden');
process.exit(failures ? 1 : 0);
