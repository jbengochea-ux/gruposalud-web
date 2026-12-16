import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const texto = (max: number) =>
  z.string().trim().min(1, 'No puede estar vacío').max(max, `Máximo ${max} caracteres`);
const ancla = z.string().regex(/^#[a-z0-9-]+$/, 'Tiene que ser un ancla como #contacto');
const codigoPlan = z.string().regex(/^\d{4}\/\d{2,3}$/, 'Código de plan inválido (formato 4129/19)');
const orden = (max: number) => z.number().int().min(1).max(max);
const campo = z.strictObject({ etiqueta: texto(40), placeholder: texto(60) });

const sitio = defineCollection({
  loader: file('src/content/sitio.json'),
  schema: z.strictObject({
    logoAlt: texto(60),
    nav: z.array(z.strictObject({ texto: texto(20), href: ancla })).min(1).max(8),
    botonHgestion: z.strictObject({ texto: texto(20), url: z.url() }),
    botonContacto: z.strictObject({ texto: texto(20), href: ancla }),
    telefono: z.strictObject({ texto: texto(30), href: z.string().regex(/^tel:\+\d{8,15}$/, 'Formato tel:+549...') }),
    horarioLargo: texto(60),
    horarioCorto: texto(40),
    email: z.email('Email inválido'),
    linkedin: z.url(),
    footer: z.strictObject({
      descripcion: texto(200),
      tituloContacto: texto(20),
      tituloAccesos: texto(20),
      linkCotizar: texto(30),
      linkLinkedin: texto(20),
      copyright: texto(100),
    }),
  }),
});

const secciones = defineCollection({
  loader: file('src/content/secciones.json'),
  schema: z.strictObject({
    hero: z.strictObject({
      etiqueta: texto(60),
      tituloLinea1: texto(60),
      tituloLinea2: texto(60),
      subtitulo: texto(120),
      cta: texto(25),
      tarjeta: z.strictObject({ nivel: texto(20), rotulo: texto(12), nombre: texto(30) }),
      chips: z.array(z.strictObject({ icono: texto(6), texto: texto(30) })).min(1).max(4),
    }),
    planes: z.strictObject({
      titulo: texto(80),
      subtitulo: texto(220),
      rotuloPlan: texto(12),
      rotuloRecomendacion: texto(30),
      rotuloCodigos: texto(30),
      cta: texto(25),
      verTodo: texto(40),
      verSoloNuevos: texto(40),
    }),
    nosotros: z.strictObject({ titulo: texto(70), texto: texto(260) }),
    clientes: z.strictObject({ texto: texto(200) }),
    cotizar: z.strictObject({ titulo: texto(60), texto: texto(200) }),
  }),
});

const numeros = defineCollection({
  loader: file('src/content/numeros.json'),
  schema: z.strictObject({
    orden: orden(3),
    valor: z.number().int().positive(),
    prefijo: z.string().max(2),
    texto: texto(80),
    destacado: z.boolean().optional(),
  }),
});

const planes = defineCollection({
  loader: file('src/content/planes.json'),
  schema: z.strictObject({
    orden: orden(4),
    nombre: texto(20),
    nivel: texto(14),
    para: texto(80),
    intro: texto(140),
    codigos: z.array(codigoPlan).min(1).max(6),
    items: z.array(texto(90)).min(1).max(20),
    gradiente: z.enum(['celeste-azul', 'azul-marino', 'marino-noche', 'noche-dorado']),
    acento: z.enum(['blanco', 'celeste-claro', 'dorado']),
  }),
});

const beneficios = defineCollection({
  loader: file('src/content/beneficios.json'),
  schema: z.strictObject({
    orden: orden(8),
    icono: texto(6),
    color: z.enum(['azul', 'celeste', 'dorado', 'marino']),
    titulo: texto(40),
    texto: texto(120),
  }),
});

const testimonios = defineCollection({
  loader: file('src/content/testimonios.json'),
  schema: z.strictObject({ orden: orden(6), cita: texto(420), autor: texto(60), cargo: texto(100) }),
});

const clientes = defineCollection({
  loader: file('src/content/clientes.json'),
  schema: z.strictObject({ orden: orden(40), nombre: texto(40) }),
});

const formulario = defineCollection({
  loader: file('src/content/formulario.json'),
  schema: z.strictObject({
    nombre: campo,
    email: campo,
    telefono: campo,
    empresa: campo,
    empleados: z.strictObject({ etiqueta: texto(40), opciones: z.array(texto(30)).min(2).max(6) }),
    mensaje: campo,
    boton: texto(40),
    exito: texto(120),
  }),
});

export const collections = { sitio, secciones, numeros, planes, beneficios, testimonios, clientes, formulario };
