import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

type ConOrden = 'numeros' | 'planes' | 'beneficios' | 'testimonios' | 'clientes';
type Unica = 'sitio' | 'secciones' | 'formulario';

/** Devuelve la colección ordenada por `orden`. Lanza un error (y el build falla) si la cantidad está fuera de rango o si hay órdenes repetidos. */
export async function coleccionOrdenada<C extends ConOrden>(nombre: C, min: number, max: number): Promise<CollectionEntry<C>[]> {
  const items = (await getCollection(nombre)) as CollectionEntry<C>[];
  if (items.length < min || items.length > max) {
    throw new Error(`Contenido ${nombre}.json: se esperaban entre ${min} y ${max} elementos y hay ${items.length}. Revisar el archivo.`);
  }
  const ordenDe = (e: CollectionEntry<C>) => (e.data as { orden: number }).orden;
  const ordenes = items.map(ordenDe);
  if (new Set(ordenes).size !== ordenes.length) {
    throw new Error(`Contenido ${nombre}.json: hay valores de "orden" repetidos (${ordenes.join(', ')}).`);
  }
  return items.sort((a, b) => ordenDe(a) - ordenDe(b));
}

/** Devuelve la entrada "principal" de una colección de entrada única. Lanza un error si falta. */
export async function entradaUnica<C extends Unica>(nombre: C): Promise<CollectionEntry<C>> {
  const e = await getEntry(nombre, 'principal');
  if (!e) throw new Error(`Contenido ${nombre}.json: falta la entrada "principal".`);
  return e as CollectionEntry<C>;
}
