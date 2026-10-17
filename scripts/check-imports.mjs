// Revisa las reglas de IMPORTS.md que se pueden comprobar por texto.
// Uso: npm run check:imports   (sale con código 1 si encuentra infracciones)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const EXTENSIONS = /\.(ts|tsx|js|jsx|mjs)$/;

// IMPORTS.md §2: qué módulos de shared/ puede importar cada módulo de shared/.
const SHARED_ALLOWED = {
  config: [],
  domain: [],
  api: ['config', 'auth', 'domain'],
  auth: ['api', 'config', 'lib'],
  lib: ['config'],
  ui: ['domain', 'lib', 'styles'],
  styles: [],
};
const UI_PACKAGES = /^(react|react-dom|react-router|react-router-dom|@tanstack\/)/;

const toPosix = (p) => p.split(sep).join('/');

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listFiles(full);
    return EXTENSIONS.test(name) && !name.endsWith('.d.ts') ? [full] : [];
  });
}

// Devuelve [{ spec, line, typeOnly }] para import/export ... from '...' e import('...').
function findImports(code) {
  const found = [];
  const patterns = [
    /^[ \t]*(import|export)\s+(type\s+)?(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|\w+(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+))?)\s+from\s+['"]([^'"]+)['"]/gm,
    /^[ \t]*import\s+['"]([^'"]+)['"]/gm,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  patterns.forEach((re, i) => {
    for (const m of code.matchAll(re)) {
      const spec = i === 0 ? m[3] : m[1];
      const line = code.slice(0, m.index).split('\n').length;
      found.push({ spec, line, typeOnly: i === 0 && Boolean(m[2]) });
    }
  });
  return found;
}

// Ruta interna relativa a src/ (p. ej. 'shared/ui/Button') o null si es un paquete externo.
function resolveInternal(spec, fromFile) {
  if (spec.startsWith('@/')) return spec.slice(2);
  if (spec.startsWith('.')) return toPosix(relative(SRC, resolve(dirname(fromFile), spec)));
  return null;
}

function layerOf(path) {
  const [top, second] = path.split('/');
  return { top, second };
}

const errors = [];
const report = (file, line, rule, msg) =>
  errors.push({ file: toPosix(relative(ROOT, file)), line, text: `[${rule}] ${msg}` });

for (const file of listFiles(SRC)) {
  const rel = toPosix(relative(SRC, file));
  const from = layerOf(rel);
  const isTest = /\.test\.(ts|tsx|js|jsx)$/.test(rel) || from.top === 'test';
  const code = readFileSync(file, 'utf8');

  // §7: import.meta.env solo en shared/config/.
  if (!rel.startsWith('shared/config/')) {
    code.split('\n').forEach((text, i) => {
      if (text.includes('import.meta.env')) {
        report(file, i + 1, '§7', 'import.meta.env solo se lee en shared/config/env.ts');
      }
    });
  }

  // §2: shared/domain/ no hace fetch.
  if (rel.startsWith('shared/domain/')) {
    code.split('\n').forEach((text, i) => {
      if (/\bfetch\s*\(/.test(text)) report(file, i + 1, '§2', 'shared/domain/ no hace fetch');
    });
  }

  for (const { spec, line, typeOnly } of findImports(code)) {
    if (spec.includes('../../')) report(file, line, '§4', `usa @/ en vez de "${spec}"`);

    if (spec.startsWith('@supabase/')) report(file, line, '§9', 'no se usa supabase-js');

    const target = resolveInternal(spec, file);

    if (target === null) {
      if (rel.startsWith('shared/domain/') && UI_PACKAGES.test(spec)) {
        report(file, line, '§2', `shared/domain/ es puro: no importa "${spec}"`);
      }
      continue;
    }

    const to = layerOf(target);

    // §8: src/test/ solo desde tests.
    if (to.top === 'test' && !isTest) {
      report(file, line, '§8', 'src/test/ solo se importa desde tests');
    }

    // §6: generated/ fuera de shared/api/ solo con import type.
    if (target.startsWith('shared/api/generated') && !rel.startsWith('shared/api/') && !typeOnly) {
      report(file, line, '§6', 'shared/api/generated/ fuera de shared/api/ solo con "import type"');
    }

    // §1: capas.
    if (from.top === 'features') {
      if (to.top === 'app') report(file, line, '§1', 'una feature no importa de app/');
      if (to.top === 'features' && to.second !== from.second) {
        report(file, line, '§1', `la feature "${from.second}" no importa de la feature "${to.second}"`);
      }
    }

    if (from.top === 'shared') {
      if (to.top === 'app' || to.top === 'features') {
        report(file, line, '§1', `shared/ no importa de ${to.top}/`);
      } else if (to.top === 'shared' && to.second !== from.second) {
        const allowed = SHARED_ALLOWED[from.second];
        if (allowed && !allowed.includes(to.second)) {
          report(file, line, '§2', `shared/${from.second}/ no importa de shared/${to.second}/`);
        }
      }
    }

    // §5: desde fuera, una feature solo se importa por su index.ts.
    if (to.top === 'features' && from.second !== to.second) {
      const rest = target.split('/').slice(2).join('/');
      if (rest !== '' && rest !== 'index' && !rest.startsWith('index.')) {
        report(file, line, '§5', `importa features/${to.second} solo por su index.ts`);
      }
    }
  }
}

if (errors.length) {
  console.error(`check:imports: ${errors.length} infracción(es) de IMPORTS.md\n`);
  errors.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  console.error(errors.map((e) => `${e.file}:${e.line}  ${e.text}`).join('\n'));
  process.exit(1);
}
console.log('check:imports: sin infracciones');
