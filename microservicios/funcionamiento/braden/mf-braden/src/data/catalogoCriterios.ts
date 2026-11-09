import { CriterioConfig } from '../types/braden.types';

export const CATALOGO_CRITERIOS_BRADEN: CriterioConfig[] = [
  {
    id: 'PERCEPCION_SENSORIAL',
    numero: 1,
    titulo: 'Percepción Sensorial',
    definicion: 'Capacidad para reaccionar ante una molestia relacionada con la presión.',
    opciones: [
      {
        valor: 1,
        titulo: 'Completamente limitada',
        descripcion: 'Al tener disminuido el nivel de conciencia o estar sedado, el paciente no reacciona ante estímulos dolorosos, quejándose, estremeciéndose o agarrándose, o capacidad limitada de sentir en la mayor parte del cuerpo.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Muy limitada',
        descripcion: 'Reacciona solo ante estímulos dolorosos. No puede comunicar su malestar excepto mediante quejidos o agitación o presenta un déficit sensorial que limita la capacidad de percibir dolor o molestias en más de la mitad del cuerpo.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Ligeramente limitada',
        descripcion: 'Reacciona ante órdenes verbales pero no siempre puede comunicar sus molestias o la necesidad de que le cambien de posición o presenta alguna dificultad sensorial que limita su capacidad para sentir dolor o malestar al menos en una de las extremidades.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Sin limitaciones',
        descripcion: 'Responde a órdenes verbales. No presenta déficit sensorial que pueda limitar su capacidad de expresar o sentir dolor o malestar.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'EXPOSICION_HUMEDAD',
    numero: 2,
    titulo: 'Exposición a la Humedad',
    definicion: 'Nivel de exposición de la piel a la humedad (sudoración, orina, heces).',
    opciones: [
      {
        valor: 1,
        titulo: 'Constantemente húmeda',
        descripcion: 'La piel se encuentra constantemente expuesta a la humedad por sudoración, orina. Se detecta humedad cada vez que se mueve o gira el paciente.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'A menudo húmeda',
        descripcion: 'La piel está a menudo pero no siempre húmeda. La ropa de cama se ha de cambiar al menos una vez en cada turno.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Ocasionalmente húmeda',
        descripcion: 'La piel está ocasionalmente húmeda requiriendo un cambio suplementario de ropa de cama aproximadamente una vez al día.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Raramente húmeda',
        descripcion: 'La piel está generalmente seca. La ropa de cama se cambia de acuerdo con los intervalos fijados para los cambios de rutina.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'ACTIVIDAD',
    numero: 3,
    titulo: 'Actividad',
    definicion: 'Nivel de actividad física cotidiana y capacidad de deambulación.',
    opciones: [
      {
        valor: 1,
        titulo: 'Encamado/a',
        descripcion: 'Paciente constantemente encamado/a.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'En silla',
        descripcion: 'Paciente que no puede andar o con deambulación muy limitada. No puede sostener su propio peso y necesita ayuda para poder pasar a una silla o a una silla de ruedas.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Deambula ocasionalmente',
        descripcion: 'Deambula ocasionalmente con o sin ayuda durante el día pero para distancias muy cortas. Pasa la mayor parte de las horas diurnas en la cama o en silla de ruedas.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Deambula frecuentemente',
        descripcion: 'Deambula fuera de la habitación al menos dos veces al día y dentro de la habitación al menos dos horas durante las horas de paseo.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'MOVILIDAD',
    numero: 4,
    titulo: 'Movilidad',
    definicion: 'Capacidad para cambiar y controlar la posición del cuerpo por sí mismo.',
    opciones: [
      {
        valor: 1,
        titulo: 'Completamente inmóvil',
        descripcion: 'Sin ayuda no puede realizar ningún cambio en la posición del cuerpo o de alguna extremidad.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Muy limitada',
        descripcion: 'Ocasionalmente efectúa ligeros cambios en la posición del cuerpo o de las extremidades, pero no es capaz de hacer cambios frecuentes o significativos por sí solo.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Ligeramente limitada',
        descripcion: 'Efectúa con frecuencia ligeros cambios en la posición del cuerpo o de las extremidades por sí solo/a.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Sin limitaciones',
        descripcion: 'Efectúa frecuentemente importantes cambios de posición sin ayuda.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'NUTRICION',
    numero: 5,
    titulo: 'Nutrición',
    definicion: 'Patrón usual de ingesta de alimentos, calorías y proteínas.',
    opciones: [
      {
        valor: 1,
        titulo: 'Muy pobre',
        descripcion: 'Nunca ingiere una comida completa. Rara vez toma más de un tercio de cualquier alimento que se le ofrezca. Diariamente come dos servicios o menos con aporte proteico. Bebe pocos líquidos. En ayunas o sueros >5 días.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Probablemente inadecuada',
        descripcion: 'Rara vez come una comida completa y generalmente come sólo la mitad de lo ofrecido. Ingesta proteica incluye sólo tres servicios de carne o lácteos por día. Ocasionalmente toma suplemento dietético.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Adecuada',
        descripcion: 'Toma más de la mitad de la mayoría de las comidas. Come 4 servicios al día de proteínas (carne o lácteos). Ocasionalmente rehúsa pero toma suplemento. O recibe nutrición por sonda/parenteral.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Excelente',
        descripcion: 'Ingiere la mayor parte de la comida. Nunca rehúsa una comida. Come 4 o más servicios de carne o lácteos al día. Ocasionalmente come entre horas. No requiere suplementos.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'ROCE_PELIGRO_LESIONES',
    numero: 6,
    titulo: 'Roce y Peligro de Lesiones',
    definicion: 'Fricción y fuerzas de cizallamiento generadas con las sábanas o soporte al movilizarse.',
    opciones: [
      {
        valor: 1,
        titulo: 'Problema',
        descripcion: 'Requiere moderada o máxima asistencia para ser movido. Imposible levantarlo/a sin deslizamiento entre sábanas. Se desliza frecuentemente en cama o silla con reposicionamientos constantes. Espasticidad o agitación.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Probablemente inadecuada',
        descripcion: 'Se mueve muy débilmente o requiere mínima asistencia. La piel probablemente roza contra sábanas, silla o sujeciones. En ocasiones puede resbalar hacia abajo pero mantiene posición.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Adecuada',
        descripcion: 'Se mueve en la cama y en la silla con independencia y tiene suficiente fuerza muscular para levantarse completamente al moverse. Mantiene buena posición en todo momento.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Sin limitaciones',
        descripcion: 'Efectúa frecuentemente importantes cambios de posición sin ayuda y sin riesgo de cizallamiento o fricción tisular.',
        conRiesgo: false,
      },
    ],
  },
];

