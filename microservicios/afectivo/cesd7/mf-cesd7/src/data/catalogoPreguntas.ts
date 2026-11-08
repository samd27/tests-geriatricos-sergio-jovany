import { OpcionLikert, PreguntaConfig } from '../types/cesd7.types';

export const OPCIONES_LIKERT_CESD7: OpcionLikert[] = [
  {
    valor: 0,
    texto: 'Rara vez o nunca',
    subtexto: 'Menos de 1 día a la semana',
  },
  {
    valor: 1,
    texto: 'Pocas veces o alguna vez',
    subtexto: '1 a 2 días a la semana',
  },
  {
    valor: 2,
    texto: 'Un número de veces notable',
    subtexto: '3 a 4 días a la semana',
  },
  {
    valor: 3,
    texto: 'Todo el tiempo',
    subtexto: '5 a 7 días a la semana',
  },
];

export const PREGUNTAS_CESD7: PreguntaConfig[] = [
  {
    id: 'ITEM_1',
    numero: 1,
    titulo: '¿Sintió que no podía quitarse de encima la tristeza?',
    descripcion: 'Dificultad para superar el estado de ánimo triste o decaído durante la última semana.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_2',
    numero: 2,
    titulo: '¿Le costaba concentrarse en lo que estaba haciendo?',
    descripcion: 'Problemas subjetivos para fijar la atención o concentrarse en tareas cotidianas.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_3',
    numero: 3,
    titulo: '¿Se sintió deprimido(a)?',
    descripcion: 'Sensación persistente de desánimo, tristeza profunda o decaimiento anímico.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_4',
    numero: 4,
    titulo: '¿Sintió que todo lo que hacía representaba un esfuerzo?',
    descripcion: 'Fatigabilidad, falta de energía o sobreesfuerzo percibido para realizar sus actividades.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_5',
    numero: 5,
    titulo: '¿No durmió bien?',
    descripcion: 'Trastornos del patrón de sueño: insomnio, despertares frecuentes o sueño no reparador.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_6',
    numero: 6,
    titulo: '¿Disfrutó de la vida?',
    descripcion: 'Reactivo inverso (Afecto positivo). Puntuación invertida: 0 = 3 pts, 1 = 2 pts, 2 = 1 pt, 3 = 0 pts.',
    invertida: true,
    opciones: OPCIONES_LIKERT_CESD7,
  },
  {
    id: 'ITEM_7',
    numero: 7,
    titulo: '¿Se sintió triste?',
    descripcion: 'Sentimientos explícitos de aflicción, tristeza o pesadumbre durante la última semana.',
    invertida: false,
    opciones: OPCIONES_LIKERT_CESD7,
  },
];

