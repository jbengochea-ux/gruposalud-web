// Este script NUNCA hace merge ni aprueba: eso lo hace solo el dueño en GitHub.
//
// Opera pull requests por la API REST de GitHub sin necesitar `gh` CLI.
// El token se obtiene de Git Credential Manager (`git credential fill`),
// vive solo en memoria y nunca se imprime ni se escribe a disco.
//
// Uso:
//   node scripts/github.mjs pr-crear <rama> "<título>" <archivo-cuerpo.md>
//   node scripts/github.mjs pr-estado <número>
//   node scripts/github.mjs pr-cerrar <número> "<comentario>"
//   node scripts/github.mjs get <ruta-api>

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const AYUDA = `Uso: node scripts/github.mjs <subcomando> [argumentos]

Subcomandos:
  pr-crear <rama> "<título>" <archivo-cuerpo.md>
      Abre un pull request de <rama> hacia main, con la descripción del archivo.
  pr-estado <número>
      Muestra el estado del pull request, sus chequeos y los links de la versión de prueba.
  pr-cerrar <número> "<comentario>"
      Deja un comentario y cierra el pull request (sin publicar nada).
  get <ruta-api>
      Consulta de solo lectura a la API (ej. /repos/{o}/{r}/rulesets).
      {o} y {r} se reemplazan por el dueño y el nombre del repositorio.

Este script no publica, no aprueba ni cambia configuraciones: eso lo hace solo el dueño.`;

function salirConAyuda() {
  console.error(AYUDA);
  process.exit(1);
}

function git(args, opciones = {}) {
  return execFileSync('git', args, { encoding: 'utf8', ...opciones }).trim();
}

function obtenerToken() {
  let usuario;
  try {
    usuario = git(['config', 'user.name']);
  } catch {
    console.error('Error: no se pudo leer git config user.name.');
    process.exit(1);
  }
  let salida;
  try {
    salida = execFileSync('git', ['credential', 'fill'], {
      input: `protocol=https\nhost=github.com\nusername=${usuario}\n\n`,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
    });
  } catch {
    console.error('Error: no se pudo obtener la credencial de GitHub (git credential fill).');
    process.exit(1);
  }
  const linea = salida.split(/\r?\n/).find((l) => l.startsWith('password='));
  if (!linea) {
    console.error('Error: Git Credential Manager no devolvió una credencial para github.com.');
    process.exit(1);
  }
  return linea.slice('password='.length);
}

function obtenerRepo() {
  let url;
  try {
    url = git(['remote', 'get-url', 'origin']);
  } catch {
    console.error('Error: este repositorio no tiene remoto "origin" configurado.');
    process.exit(1);
  }
  const m = url.match(/github\.com[/:]([^/]+)\/([^/.]+)(\.git)?$/);
  if (!m) {
    console.error('Error: el remoto "origin" no parece ser un repositorio de GitHub.');
    process.exit(1);
  }
  return { o: m[1], r: m[2] };
}

const TOKEN_CACHE = { valor: null };

async function api(metodo, ruta, cuerpo) {
  if (!TOKEN_CACHE.valor) TOKEN_CACHE.valor = obtenerToken();
  const res = await fetch('https://api.github.com' + ruta, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${TOKEN_CACHE.valor}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'gruposalud-web-script',
      ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await res.text();
  if (!res.ok) {
    console.error(`Error ${res.status}: ${texto}`);
    process.exit(1);
  }
  return texto ? JSON.parse(texto) : null;
}

function imprimir(x) {
  console.log(JSON.stringify(x, null, 2));
}

async function prCrear([rama, titulo, archivo]) {
  if (!rama || !titulo || !archivo) salirConAyuda();
  let body;
  try {
    body = readFileSync(archivo, 'utf8');
  } catch {
    console.error(`Error: no se pudo leer el archivo de descripción "${archivo}".`);
    process.exit(1);
  }
  const { o, r } = obtenerRepo();
  const pr = await api('POST', `/repos/${o}/${r}/pulls`, {
    title: titulo,
    head: rama,
    base: 'main',
    body,
  });
  console.log(`PR #${pr.number}: ${pr.html_url}`);
}

function validarNumero(n) {
  if (!n || !/^\d+$/.test(n)) salirConAyuda();
  return n;
}

async function prEstado([numero]) {
  const n = validarNumero(numero);
  const { o, r } = obtenerRepo();
  const pr = await api('GET', `/repos/${o}/${r}/pulls/${n}`);
  const checks = await api('GET', `/repos/${o}/${r}/commits/${pr.head.sha}/check-runs`);
  const comentarios = await api('GET', `/repos/${o}/${r}/issues/${n}/comments`);
  const urlsPrueba = [];
  for (const c of comentarios || []) {
    const encontradas = (c.body || '').match(/https?:\/\/[^\s)\]>"'`]+/g) || [];
    for (const u of encontradas) {
      if (u.includes('workers.dev') && !urlsPrueba.includes(u)) urlsPrueba.push(u);
    }
  }
  imprimir({
    numero: pr.number,
    estado: pr.state,
    merged: pr.merged,
    mergeable_state: pr.mergeable_state,
    autor: pr.user?.login,
    checks: (checks?.check_runs || []).map((c) => ({
      name: c.name,
      status: c.status,
      conclusion: c.conclusion,
      app: c.app?.slug,
    })),
    urlsPrueba,
  });
}

async function prCerrar([numero, comentario]) {
  const n = validarNumero(numero);
  if (!comentario) salirConAyuda();
  const { o, r } = obtenerRepo();
  await api('POST', `/repos/${o}/${r}/issues/${n}/comments`, { body: comentario });
  const pr = await api('PATCH', `/repos/${o}/${r}/pulls/${n}`, { state: 'closed' });
  console.log(`PR #${pr.number} cerrado.`);
}

async function get([ruta]) {
  if (!ruta || !ruta.startsWith('/')) salirConAyuda();
  let rutaFinal = ruta;
  if (ruta.includes('{o}') || ruta.includes('{r}')) {
    const { o, r } = obtenerRepo();
    rutaFinal = ruta.replaceAll('{o}', o).replaceAll('{r}', r);
  }
  imprimir(await api('GET', rutaFinal));
}

const [subcomando, ...args] = process.argv.slice(2);
const subcomandos = {
  'pr-crear': prCrear,
  'pr-estado': prEstado,
  'pr-cerrar': prCerrar,
  get,
};

if (!subcomando || !subcomandos[subcomando]) salirConAyuda();
await subcomandos[subcomando](args);
