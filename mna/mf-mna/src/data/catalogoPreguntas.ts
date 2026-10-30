import { PreguntaConfig } from '../types/mna.types';

export const PREGUNTAS_MNA: PreguntaConfig[] = [
  {
    id: 'ITEM_A',
    letra: 'A',
    titulo: '¿Ha perdido el apetito?',
    descripcion: '¿Ha comido menos por falta de apetito, problemas digestivos, dificultades de masticación o deglución en los últimos 3 meses?',
    opciones: [
      { valor: 0, texto: 'Ha comido mucho menos', subtexto: 'Disminución severa de la ingesta' },
      { valor: 1, texto: 'Ha comido menos', subtexto: 'Disminución moderada o parcial' },
      { valor: 2, texto: 'Ha comido igual', subtexto: 'Ingesta habitual preservada' },
    ],
  },
  {
    id: 'ITEM_B',
    letra: 'B',
    titulo: 'Pérdida reciente de peso (< 3 meses)',
    descripcion: 'Pérdida involuntaria de peso corporal documentada o referida en el último trimestre.',
    opciones: [
      { valor: 0, texto: 'Pérdida de peso > 3 kg', subtexto: 'Pérdida de peso severa' },
      { valor: 1, texto: 'No lo sabe', subtexto: 'Desconoce o no tiene certeza' },
      { valor: 2, texto: 'Pérdida de peso entre 1 y 3 kg', subtexto: 'Pérdida leve a moderada' },
      { valor: 3, texto: 'No ha habido pérdida de peso', subtexto: 'Peso estable' },
    ],
  },
  {
    id: 'ITEM_C',
    letra: 'C',
    titulo: 'Movilidad',
    descripcion: 'Capacidad de desplazamiento y autonomía motriz del paciente.',
    opciones: [
      { valor: 0, texto: 'De la cama al sillón', subtexto: 'Confinado a cama o silla' },
      { valor: 1, texto: 'Autonomía en el interior', subtexto: 'Se desplaza dentro de su domicilio' },
      { valor: 2, texto: 'Sale del domicilio', subtexto: 'Capaz de desplazarse al exterior' },
    ],
  },
  {
    id: 'ITEM_D',
    letra: 'D',
    titulo: '¿Ha tenido una enfermedad aguda o estrés psicológico?',
    descripcion: 'Presencia de eventos mórbidos agudos, cirugías recientes, hospitalización o estrés emocional severo en los últimos 3 meses.',
    opciones: [
      { valor: 0, texto: 'Sí', subtexto: 'Ha presentado evento agudo o estrés psicológico' },
      { valor: 2, texto: 'No', subtexto: 'Sin evento agudo ni situación de estrés reciente' },
    ],
  },
  {
    id: 'ITEM_E',
    letra: 'E',
    titulo: 'Problemas neuropsicológicos',
    descripcion: 'Presencia de deterioro cognitivo, demencia diagnosticada o trastorno depresivo.',
    opciones: [
      { valor: 0, texto: 'Demencia o depresión grave', subtexto: 'Deterioro severo diagnosticado' },
      { valor: 1, texto: 'Demencia moderada', subtexto: 'Deterioro o afectación moderada' },
      { valor: 2, texto: 'Sin problemas psicológicos', subtexto: 'Estado cognitivo y anímico normal' },
    ],
  },
];

