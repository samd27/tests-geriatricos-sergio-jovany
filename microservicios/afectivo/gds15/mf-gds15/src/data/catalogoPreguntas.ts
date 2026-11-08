import { PreguntaConfig } from '../types/gds15.types';

export const PREGUNTAS_GDS15: PreguntaConfig[] = [
  {
    id: 'ITEM_1',
    numero: 1,
    titulo: '¿En general, está satisfecho(a) con su vida?',
    descripcion: 'Evalúa la satisfacción vital global de la persona mayor.',
    invertida: true,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Satisfecho(a) con su vida', esDepresion: false },
      { valor: 0, texto: 'No', subtexto: 'Insatisfacción vital', esDepresion: true },
    ],
  },
  {
    id: 'ITEM_2',
    numero: 2,
    titulo: '¿Ha abandonado muchas de sus tareas habituales y aficiones?',
    descripcion: 'Pérdida de interés o abandono de actividades que antes disfrutaba (anhedonia).',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Abandono de actividades', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Mantiene sus aficiones', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_3',
    numero: 3,
    titulo: '¿Siente que su vida está vacía?',
    descripcion: 'Sensación de vacío existencial o falta de sentido.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Sensación de vacío', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Vida con propósito', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_4',
    numero: 4,
    titulo: '¿Se siente con frecuencia aburrido(a)?',
    descripcion: 'Presencia persistente de apatía o aburrimiento.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Aburrimiento frecuente', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Activo(a) e interesado(a)', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_5',
    numero: 5,
    titulo: '¿Se encuentra de buen humor la mayor parte del tiempo?',
    descripcion: 'Estado afectivo habitual predominantemente positivo.',
    invertida: true,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Buen humor habitual', esDepresion: false },
      { valor: 0, texto: 'No', subtexto: 'Ánimo disfórico o decaído', esDepresion: true },
    ],
  },
  {
    id: 'ITEM_6',
    numero: 6,
    titulo: '¿Teme que algo malo pueda ocurrirle?',
    descripcion: 'Ansiedad anticipatoria, aprensión o preocupación persistente.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Temor o aprensión', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Tranquilo(a) y seguro(a)', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_7',
    numero: 7,
    titulo: '¿Se siente feliz la mayor parte del tiempo?',
    descripcion: 'Percepción subjetiva de bienestar y alegría la mayor parte del tiempo.',
    invertida: true,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Sensación de felicidad', esDepresion: false },
      { valor: 0, texto: 'No', subtexto: 'Tristeza predominante', esDepresion: true },
    ],
  },
  {
    id: 'ITEM_8',
    numero: 8,
    titulo: '¿Con frecuencia se siente desamparado(a), desprotegido(a)?',
    descripcion: 'Sentimientos de desamparo, indefensión o falta de apoyo percibido.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Sentimiento de desamparo', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Acompañado(a) y protegido(a)', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_9',
    numero: 9,
    titulo: '¿Prefiere usted quedarse en casa, más que salir y hacer cosas nuevas?',
    descripcion: 'Aislamiento o repliegue social y renuencia a actividades exteriores.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Preferencia por aislamiento', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Dispuesto(a) a salir y explorar', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_10',
    numero: 10,
    titulo: '¿Cree que tiene más problemas de memoria que la mayoría de la gente?',
    descripcion: 'Quejas subjetivas de memoria o preocupación por el rendimiento cognitivo.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Preocupación por memoria', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Memoria acorde a su edad', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_11',
    numero: 11,
    titulo: '¿En estos momentos, piensa que es estupendo estar vivo(a)?',
    descripcion: 'Aprecio por la vida y vitalidad en el momento presente.',
    invertida: true,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Aprecio por la vida', esDepresion: false },
      { valor: 0, texto: 'No', subtexto: 'Desinterés por vivir', esDepresion: true },
    ],
  },
  {
    id: 'ITEM_12',
    numero: 12,
    titulo: '¿Actualmente se siente un(a) inútil?',
    descripcion: 'Sentimientos de inutilidad, autorreproche o baja autoestima.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Sentimiento de inutilidad', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Se percibe útil y valioso(a)', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_13',
    numero: 13,
    titulo: '¿Se siente lleno(a) de energía?',
    descripcion: 'Nivel percibido de vigor físico y vitalidad anímica.',
    invertida: true,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Energía y vitalidad', esDepresion: false },
      { valor: 0, texto: 'No', subtexto: 'Fatiga o falta de energía', esDepresion: true },
    ],
  },
  {
    id: 'ITEM_14',
    numero: 14,
    titulo: '¿Se siente sin esperanza en este momento?',
    descripcion: 'Desesperanza hacia el futuro (indicador de riesgo clínico).',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Sensación de desesperanza', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Mantiene la esperanza', esDepresion: false },
    ],
  },
  {
    id: 'ITEM_15',
    numero: 15,
    titulo: '¿Piensa que la mayoría de la gente está en mejor situación que usted?',
    descripcion: 'Comparación social desfavorable o sensación de desventaja.',
    invertida: false,
    opciones: [
      { valor: 1, texto: 'Sí', subtexto: 'Percepción de desventaja', esDepresion: true },
      { valor: 0, texto: 'No', subtexto: 'Conforme con su situación', esDepresion: false },
    ],
  },
];

