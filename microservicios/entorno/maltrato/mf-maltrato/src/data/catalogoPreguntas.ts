import { PreguntaMaltrato, SeccionMaltrato } from '../types/maltrato.types';

export const OPCIONES_FRECUENCIA = [
  { valor: 1, etiqueta: 'Una vez' },
  { valor: 2, etiqueta: 'Pocas veces' },
  { valor: 3, etiqueta: 'Muchas veces' },
  { valor: 99, etiqueta: 'No respondió' },
];

export const OPCIONES_ANIOS = [
  { valor: 1, etiqueta: '1 año o menos' },
  { valor: 2, etiqueta: '2 años' },
  { valor: 3, etiqueta: '3 años' },
  { valor: 4, etiqueta: '4 años' },
  { valor: 5, etiqueta: '5 o más años' },
  { valor: 98, etiqueta: 'No recuerda' },
];

export const OPCIONES_PARENTESCO = [
  'Hijo / Hija',
  'Cónyuge / Pareja',
  'Yerno / Nuera',
  'Nieto / Nieta',
  'Hermano / Hermana',
  'Cuidador / Cuidadora',
  'Otro familiar',
  'Vecino / Conocido',
  'Persona desconocida',
  'Otro',
];

export const OPCIONES_SEXO_AGRESOR = [
  'Hombre',
  'Mujer',
];

export const SECCIONES_MALTRATO: SeccionMaltrato[] = [
  {
    id: 'FISICO',
    titulo: 'Maltrato Físico',
    descripcion: 'Agresiones físicas, golpes, empujones o ataques con objetos o armas durante los últimos 12 meses.',
    preguntas: [
      {
        id: 'P1',
        numero: 1,
        dominio: 'FISICO',
        dominioEtiqueta: 'Maltrato Físico',
        enunciado: '¿Le han golpeado?',
      },
      {
        id: 'P2',
        numero: 2,
        dominio: 'FISICO',
        dominioEtiqueta: 'Maltrato Físico',
        enunciado: '¿Le han dado puñetazos o patadas?',
      },
      {
        id: 'P3',
        numero: 3,
        dominio: 'FISICO',
        dominioEtiqueta: 'Maltrato Físico',
        enunciado: '¿Le han empujado o le han jalado el pelo?',
      },
      {
        id: 'P4',
        numero: 4,
        dominio: 'FISICO',
        dominioEtiqueta: 'Maltrato Físico',
        enunciado: '¿Le han aventado algún objeto?',
      },
      {
        id: 'P5',
        numero: 5,
        dominio: 'FISICO',
        dominioEtiqueta: 'Maltrato Físico',
        enunciado: '¿Le han agredido con algún cuchillo o navaja?',
      },
    ],
  },
  {
    id: 'PSICOLOGICO',
    titulo: 'Maltrato Psicológico',
    descripcion: 'Humillaciones, burlas, aislamiento, indiferencia o conductas que provocan miedo y vulnerabilidad.',
    preguntas: [
      {
        id: 'P6',
        numero: 6,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿Le han humillado o se han burlado de usted?',
      },
      {
        id: 'P7',
        numero: 7,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿Le han tratado con indiferencia o le han ignorado?',
      },
      {
        id: 'P8',
        numero: 8,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿Le han aislado o le han corrido de la casa?',
      },
      {
        id: 'P9',
        numero: 9,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿Le han hecho sentir miedo?',
      },
      {
        id: 'P10',
        numero: 10,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿No han respetado sus decisiones?',
      },
      {
        id: 'P11',
        numero: 11,
        dominio: 'PSICOLOGICO',
        dominioEtiqueta: 'Maltrato Psicológico',
        enunciado: '¿Le han prohibido salir o que la visiten?',
      },
    ],
  },
  {
    id: 'NEGLIGENCIA',
    titulo: 'Negligencia',
    descripcion: 'Omisión o privación en la provisión de ropa, medicamentos, protección o acceso a la vivienda.',
    preguntas: [
      {
        id: 'P12',
        numero: 12,
        dominio: 'NEGLIGENCIA',
        dominioEtiqueta: 'Negligencia',
        enunciado: '¿Le han dejado de proporcionar la ropa, el calzado, etc?',
      },
      {
        id: 'P13',
        numero: 13,
        dominio: 'NEGLIGENCIA',
        dominioEtiqueta: 'Negligencia',
        enunciado: '¿Le han dejado de suministrar los medicamentos que necesita?',
      },
      {
        id: 'P14',
        numero: 14,
        dominio: 'NEGLIGENCIA',
        dominioEtiqueta: 'Negligencia',
        enunciado: '¿Le han negado protección cuando la necesita?',
      },
      {
        id: 'P15',
        numero: 15,
        dominio: 'NEGLIGENCIA',
        dominioEtiqueta: 'Negligencia',
        enunciado: '¿Le han negado acceso a la casa que habita?',
      },
    ],
  },
  {
    id: 'ECONOMICO',
    titulo: 'Maltrato Económico / Financiero',
    descripcion: 'Manejo no consentido de dinero, despojo de bienes, venta indebida o presión sobre la propiedad.',
    preguntas: [
      {
        id: 'P16',
        numero: 16,
        dominio: 'ECONOMICO',
        dominioEtiqueta: 'Maltrato Económico',
        enunciado: '¿Alguien ha manejado o maneja su dinero sin su consentimiento?',
      },
      {
        id: 'P17',
        numero: 17,
        dominio: 'ECONOMICO',
        dominioEtiqueta: 'Maltrato Económico',
        enunciado: '¿Le han quitado su dinero?',
      },
      {
        id: 'P18',
        numero: 18,
        dominio: 'ECONOMICO',
        dominioEtiqueta: 'Maltrato Económico',
        enunciado: '¿Le han tomado sin permiso algún bien de su propiedad?',
      },
      {
        id: 'P19',
        numero: 19,
        dominio: 'ECONOMICO',
        dominioEtiqueta: 'Maltrato Económico',
        enunciado: '¿Le han vendido alguna propiedad de su pertenencia sin su consentimiento?',
      },
      {
        id: 'P20',
        numero: 20,
        dominio: 'ECONOMICO',
        dominioEtiqueta: 'Maltrato Económico',
        enunciado: '¿Le han presionado para que deje de ser usted el propietario de su casa o de alguna otra propiedad?',
      },
    ],
  },
  {
    id: 'SEXUAL',
    titulo: 'Maltrato Sexual',
    descripcion: 'Exigencia de contacto o tocamientos de índole sexual sin el libre consentimiento de la persona.',
    preguntas: [
      {
        id: 'P21',
        numero: 21,
        dominio: 'SEXUAL',
        dominioEtiqueta: 'Maltrato Sexual',
        enunciado: '¿Le han exigido tener relaciones sexuales aunque usted no quiera?',
      },
      {
        id: 'P22',
        numero: 22,
        dominio: 'SEXUAL',
        dominioEtiqueta: 'Maltrato Sexual',
        enunciado: '¿Le han tocado sus genitales sin su consentimiento?',
      },
    ],
  },
];

export const TODAS_LAS_PREGUNTAS: PreguntaMaltrato[] = SECCIONES_MALTRATO.flatMap(s => s.preguntas);

