import { OpcionRespuesta, PreguntaDiazVeigaConfig } from '../types/diazVeiga.types';

const OPCIONES_SI_NO: OpcionRespuesta[] = [
  { valor: 1, etiqueta: 'Sí', descripcion: 'Cuenta actualmente con este vínculo en su entorno' },
  { valor: 2, etiqueta: 'No', descripcion: 'No cuenta con este vínculo actualmente' },
];

const OPCIONES_FRECUENCIA: OpcionRespuesta[] = [
  { valor: 1, etiqueta: '1: Menos de una vez al mes', descripcion: 'Contacto presencial o telefónico esporádico' },
  { valor: 2, etiqueta: '2: 1 o 2 veces al mes', descripcion: 'Contacto periódico mensual' },
  { valor: 3, etiqueta: '3: 1 vez a la semana o más', descripcion: 'Contacto frecuente semanal o continuo' },
];

const OPCIONES_TIPO_APOYO: OpcionRespuesta[] = [
  { valor: 1, etiqueta: 'a: Apoyo emocional', descripcion: 'Afecto, compañía, escucha o respaldo emocional' },
  { valor: 2, etiqueta: 'b: Apoyo instrumental', descripcion: 'Ayuda práctica, cuidados, compras, traslados o apoyo material' },
];

const OPCIONES_SATISFACCION: OpcionRespuesta[] = [
  { valor: 1, etiqueta: '1: Poco', descripcion: 'Satisfacción baja con el apoyo recibido' },
  { valor: 2, etiqueta: '2: Algo', descripcion: 'Satisfacción moderada o parcial' },
  { valor: 3, etiqueta: '3: Mucho', descripcion: 'Satisfacción alta o plena con la relación' },
];

export const CATALOGO_PREGUNTAS_DIAZ_VEIGA: PreguntaDiazVeigaConfig[] = [
  // Bloque I: Identificación
  {
    id: 'P1',
    numero: 1,
    codigo: 'ESTADO_CIVIL',
    bloque: 'Identificación',
    titulo: 'Estado civil',
    instruccion: 'Seleccione la situación conyugal actual. Si es Casado/a, se habilitará el análisis de la relación con el cónyuge.',
    opciones: [
      { valor: 1, etiqueta: 'Casado/a', descripcion: 'Habilita las preguntas sobre la relación con su cónyuge' },
      { valor: 2, etiqueta: 'Soltero/a', descripcion: 'Sin cónyuge en el bloque de relaciones' },
      { valor: 3, etiqueta: 'Viudo/a', descripcion: 'Sin cónyuge en el bloque de relaciones' },
    ],
  },
  {
    id: 'P2',
    numero: 2,
    codigo: 'TIENE_HIJOS',
    bloque: 'Identificación',
    titulo: '¿Tiene usted hijos?',
    instruccion: 'Indique si la persona mayor tiene hijos con vida para explorar el vínculo.',
    opciones: OPCIONES_SI_NO,
  },
  {
    id: 'P3',
    numero: 3,
    codigo: 'TIENE_PARIENTES',
    bloque: 'Identificación',
    titulo: '¿Tiene usted "parientes": sobrinos, hermanos, primos, etc.?',
    instruccion: 'Indique si mantiene existencia de familiares o parientes próximos distintos a cónyuge e hijos.',
    opciones: OPCIONES_SI_NO,
  },
  {
    id: 'P4',
    numero: 4,
    codigo: 'TIENE_AMIGOS',
    bloque: 'Identificación',
    titulo: '¿Tiene usted relación con amigos?',
    instruccion: 'Indique si la persona mayor mantiene vínculo o trato con amistades.',
    opciones: OPCIONES_SI_NO,
  },

  // Bloque II: Análisis de las relaciones - Cónyuge
  {
    id: 'P5',
    numero: 5,
    codigo: 'CONYUGE_FRECUENCIA',
    bloque: 'Cónyuge',
    titulo: '¿Con qué frecuencia ve y habla usted con su cónyuge?',
    instruccion: 'Frecuencia de contacto presencial y conversación con su cónyuge.',
    condicionVisible: (respuestas) => respuestas['P1'] === 1,
    opciones: OPCIONES_FRECUENCIA,
  },
  {
    id: 'P6',
    numero: 6,
    codigo: 'CONYUGE_APOYO',
    bloque: 'Cónyuge',
    titulo: '¿Qué tipo de apoyo le proporciona la relación con su cónyuge?',
    instruccion: 'Codifique la opción principal según Anexo 24: a (Apoyo emocional) o b (Apoyo instrumental).',
    condicionVisible: (respuestas) => respuestas['P1'] === 1,
    opciones: OPCIONES_TIPO_APOYO,
  },
  {
    id: 'P7',
    numero: 7,
    codigo: 'CONYUGE_SATISFACCION',
    bloque: 'Cónyuge',
    titulo: '¿En qué grado está satisfecho de la relación que tiene con su cónyuge?',
    instruccion: 'Percepción subjetiva de satisfacción con el apoyo recibido del cónyuge.',
    condicionVisible: (respuestas) => respuestas['P1'] === 1,
    opciones: OPCIONES_SATISFACCION,
  },

  // Bloque II: Análisis de las relaciones - Hijos
  {
    id: 'P8',
    numero: 8,
    codigo: 'HIJOS_FRECUENCIA',
    bloque: 'Hijos',
    titulo: '¿Con qué frecuencia ve y habla usted con sus hijos?',
    instruccion: 'Frecuencia con la que ve y conversa con sus hijos.',
    condicionVisible: (respuestas) => respuestas['P2'] === 1,
    opciones: OPCIONES_FRECUENCIA,
  },
  {
    id: 'P9',
    numero: 9,
    codigo: 'HIJOS_APOYO',
    bloque: 'Hijos',
    titulo: '¿Qué tipo de apoyo le proporcionan sus hijos?',
    instruccion: 'Codifique según Anexo 24: a (Apoyo emocional) o b (Apoyo instrumental).',
    condicionVisible: (respuestas) => respuestas['P2'] === 1,
    opciones: OPCIONES_TIPO_APOYO,
  },
  {
    id: 'P10',
    numero: 10,
    codigo: 'HIJOS_SATISFACCION',
    bloque: 'Hijos',
    titulo: '¿En qué grado está satisfecho de la relación que tiene con sus hijos?',
    instruccion: 'Percepción subjetiva de satisfacción con la relación filial.',
    condicionVisible: (respuestas) => respuestas['P2'] === 1,
    opciones: OPCIONES_SATISFACCION,
  },

  // Bloque II: Análisis de las relaciones - Familiares próximos
  {
    id: 'P11',
    numero: 11,
    codigo: 'FAMILIARES_FRECUENCIA',
    bloque: 'Familiares próximos',
    titulo: '¿Con qué frecuencia ve y habla usted con sus familiares o parientes?',
    instruccion: 'Frecuencia de contacto con hermanos, sobrinos, primos u otros parientes cercanos.',
    condicionVisible: (respuestas) => respuestas['P3'] === 1,
    opciones: OPCIONES_FRECUENCIA,
  },
  {
    id: 'P12',
    numero: 12,
    codigo: 'FAMILIARES_APOYO',
    bloque: 'Familiares próximos',
    titulo: '¿Qué tipo de apoyo le proporcionan estos familiares?',
    instruccion: 'Codifique según Anexo 24: a (Apoyo emocional) o b (Apoyo instrumental).',
    condicionVisible: (respuestas) => respuestas['P3'] === 1,
    opciones: OPCIONES_TIPO_APOYO,
  },
  {
    id: 'P13',
    numero: 13,
    codigo: 'FAMILIARES_SATISFACCION',
    bloque: 'Familiares próximos',
    titulo: '¿En qué grado está satisfecho de la relación con estas personas?',
    instruccion: 'Percepción subjetiva de satisfacción con el vínculo hacia sus parientes.',
    condicionVisible: (respuestas) => respuestas['P3'] === 1,
    opciones: OPCIONES_SATISFACCION,
  },

  // Bloque II: Análisis de las relaciones - Amigos
  {
    id: 'P14',
    numero: 14,
    codigo: 'AMIGOS_FRECUENCIA',
    bloque: 'Amigos',
    titulo: '¿Con qué frecuencia ve y habla usted con sus amigos?',
    instruccion: 'Frecuencia con la que ve y conversa con su red de amistades.',
    condicionVisible: (respuestas) => respuestas['P4'] === 1,
    opciones: OPCIONES_FRECUENCIA,
  },
  {
    id: 'P15',
    numero: 15,
    codigo: 'AMIGOS_APOYO',
    bloque: 'Amigos',
    titulo: '¿Qué tipo de apoyo le proporcionan estas personas?',
    instruccion: 'Codifique según Anexo 24: a (Apoyo emocional) o b (Apoyo instrumental).',
    condicionVisible: (respuestas) => respuestas['P4'] === 1,
    opciones: OPCIONES_TIPO_APOYO,
  },
  {
    id: 'P16',
    numero: 16,
    codigo: 'AMIGOS_SATISFACCION',
    bloque: 'Amigos',
    titulo: '¿En qué grado está satisfecho de la relación con sus amigos?',
    instruccion: 'Percepción subjetiva de satisfacción con su red de amistad.',
    condicionVisible: (respuestas) => respuestas['P4'] === 1,
    opciones: OPCIONES_SATISFACCION,
  },
];

