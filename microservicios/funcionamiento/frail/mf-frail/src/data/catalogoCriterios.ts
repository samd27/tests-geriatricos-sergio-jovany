import { CriterioConfig } from '../types/frail.types';

export const ENFERMEDADES_OFICIALES_FRAIL = [
  'Hipertensión arterial sistémica',
  'Diabetes',
  'Cáncer (otro que no sea cáncer menor en piel)',
  'Enfermedad pulmonar crónica',
  'Cardiopatía isquémica',
  'Insuficiencia cardíaca congestiva',
  'Angina',
  'Asma',
  'Artritis (incluye osteoartrosis y artritis reumatoide)',
  'Enfermedad vascular cerebral (embolia)',
  'Enfermedad renal crónica',
];

export const CATALOGO_CRITERIOS_FRAIL: CriterioConfig[] = [
  {
    id: 'FATIGA',
    numero: 1,
    titulo: 'Fatiga (Fatigue)',
    definicion:
      'En las últimas 4 semanas; ¿Qué tanto tiempo se sintió cansado o fatigado? (Respuestas 1 o 2 puntúan como 1 punto; respuestas 3, 4 o 5 puntúan como 0 puntos).',
    opciones: [
      {
        valor: 1,
        titulo: 'Todo el tiempo',
        descripcion: 'Se siente cansado o fatigado constantemente durante todo el día.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'La mayor parte del tiempo',
        descripcion: 'Sensación de agotamiento durante gran parte de los días de la semana.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Algo de tiempo',
        descripcion: 'Cansancio intermitente o moderado sólo en algunos momentos.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Muy poco tiempo',
        descripcion: 'Agotamiento ocasional o raro; habitualmente se siente con energía.',
        conRiesgo: false,
      },
      {
        valor: 5,
        titulo: 'Nada de tiempo',
        descripcion: 'No ha experimentado sensación de cansancio ni fatiga en las últimas 4 semanas.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'RESISTENCIA',
    numero: 2,
    titulo: 'Resistencia (Resistance)',
    definicion:
      'Usted solo sin ningún auxiliar como bastón o andadera; ¿Tiene dificultad para subir 10 escalones (una escalera)?',
    opciones: [
      {
        valor: 1,
        titulo: 'Sí (Tiene dificultad)',
        descripcion: 'Presenta dificultad, fatiga extrema o incapacidad para subir 10 escalones sin apoyo técnico.',
        conRiesgo: true,
      },
      {
        valor: 0,
        titulo: 'No (Sin dificultad)',
        descripcion: 'Sube los 10 escalones de forma independiente y sin auxiliares técnicos.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'AEROBICA',
    numero: 3,
    titulo: 'Actividad Aeróbica (Aerobic)',
    definicion:
      'Usted solo sin ningún auxiliar como bastón o andadera; ¿Tiene dificultad para caminar 100 metros (dos cuadras) sin descansar?',
    opciones: [
      {
        valor: 1,
        titulo: 'Sí (Tiene dificultad)',
        descripcion: 'Requiere detenerse a descansar o tiene dificultad para recorrer 100 metros caminando solo.',
        conRiesgo: true,
      },
      {
        valor: 0,
        titulo: 'No (Sin dificultad)',
        descripcion: 'Camina 100 metros continuos (dos cuadras) sin necesidad de detenerse ni usar bastón/andadera.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'ENFERMEDADES',
    numero: 4,
    titulo: 'Enfermedades / Multimorbilidad (Illnesses)',
    definicion:
      'Para las 11 enfermedades evaluadas: ¿Algún médico le ha comentado que padece la enfermedad? (0-4 enfermedades = 0 puntos · 5-11 enfermedades = 1 punto).',
    opciones: [
      {
        valor: 1,
        titulo: '5 o más enfermedades (Multimorbilidad)',
        descripcion: 'El paciente presenta 5 o más comorbilidades crónicas diagnosticadas (+1 punto de fragilidad).',
        conRiesgo: true,
      },
      {
        valor: 0,
        titulo: '0 a 4 enfermedades',
        descripcion: 'El paciente presenta entre 0 y 4 comorbilidades crónicas diagnosticadas (0 puntos).',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'PERDIDA_PESO',
    numero: 5,
    titulo: 'Pérdida de Peso (Loss of weight)',
    definicion:
      'Cambio de peso involuntario en el último año: [(Peso hace un año – Peso actual) / Peso hace un año] * 100. Si la pérdida es ≥ 5% suma 1 punto; si es ≤ 4% suma 0 puntos.',
    opciones: [
      {
        valor: 1,
        titulo: 'Sí, pérdida involuntaria ≥ 5%',
        descripcion: 'Ha perdido el 5% o más de su peso corporal total en los últimos 12 meses (+1 punto).',
        conRiesgo: true,
      },
      {
        valor: 0,
        titulo: 'No, sin pérdida o menor al 5%',
        descripcion: 'Peso estable, pérdida inferior al 5% o aumento de peso en el último año (0 puntos).',
        conRiesgo: false,
      },
    ],
  },
];

