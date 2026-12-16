// Puerta previa al build: Astro ignora en silencio los JSON mal escritos (build en verde con contenido vacío).
// Este chequeo hace fallar el build (exit 1) si falta un archivo o si un JSON no se puede leer.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const ESPERADOS = ['sitio', 'secciones', 'numeros', 'planes', 'beneficios', 'testimonios', 'clientes', 'formulario'];
const dir = new URL('../src/content/', import.meta.url);
let errores = 0;

for (const nombre of ESPERADOS) {
  if (!existsSync(new URL(`${nombre}.json`, dir))) {
    errores++;
    console.error(`✗ Falta el archivo src/content/${nombre}.json`);
  }
}

if (existsSync(dir)) {
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    try {
      const datos = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
      if (datos === null || typeof datos !== 'object' || Array.isArray(datos) || Object.keys(datos).length === 0) {
        errores++;
        console.error(`✗ src/content/${f}: tiene que ser un objeto { "clave": { ... } } con al menos una entrada`);
      }
    } catch (e) {
      errores++;
      console.error(`✗ src/content/${f}: JSON mal escrito → ${e.message}`);
    }
  }
}

if (errores) {
  console.error(`\n${errores} problema(s) en el contenido. Corregir antes de publicar.`);
  process.exit(1);
}
console.log(`✓ Contenido JSON bien formado (${ESPERADOS.length} archivos)`);
