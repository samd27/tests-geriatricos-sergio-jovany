import { CriterioConfig } from '../types/norton.types';

export const CATALOGO_CRITERIOS_NORTON: CriterioConfig[] = [
  {
    id: 'ESTADO_FISICO',
    numero: 1,
    titulo: 'Estado Físico General',
    definicion: 'Condición clínica general de la persona mayor, valorando el estado nutricional, hidratación y masa muscular.',
    opciones: [
      {
        valor: 1,
        titulo: 'Muy mala / Muy malo',
        descripcion: 'Estado general sumamente deteriorado, desnutrición severa, caquexia, deshidratación grave o paciente en situación crítica.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Malo',
        descripcion: 'Compromiso evidente del estado nutricional o general, delgadez pronunciada, palidez o enfermedad crónica descompensada.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Débil',
        descripcion: 'Estado general regular, delgadez moderada o ligera merma en la ingesta y fuerza física, pero estable.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Bueno',
        descripcion: 'Excelente condición física general, nutrición e hidratación adecuadas, masa muscular conservada.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'ESTADO_MENTAL',
    numero: 2,
    titulo: 'Estado Mental',
    definicion: 'Nivel de conciencia, orientación témporo-espacial y capacidad de respuesta al entorno.',
    opciones: [
      {
        valor: 1,
        titulo: 'Estuporoso / Comatoso',
        descripcion: 'Paciente inconsciente o que responde únicamente a estímulos dolorosos intensos o profundos, incapacidad para expresar dolor o incomodidad.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Confuso',
        descripcion: 'Desorientado en tiempo, espacio o persona, inquietud o agitación, respuestas inapropiadas o dificultad para seguir instrucciones.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Apático',
        descripcion: 'Pasivo, desinteresado, somnoliento o con respuesta lenta a estímulos verbales, requiere motivación para cooperar.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Alerta',
        descripcion: 'Lúcido, orientado en tiempo, lugar y persona, comprende órdenes y comunica molestias o necesidades con claridad.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'ACTIVIDAD',
    numero: 3,
    titulo: 'Actividad',
    definicion: 'Grado de autonomía para la deambulación y traslados cotidianos.',
    opciones: [
      {
        valor: 1,
        titulo: 'En cama (Encamado)',
        descripcion: 'Permanece constantemente en cama durante todo el día, dependiente absoluto para cualquier transferencia.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'En silla de ruedas / Sentado',
        descripcion: 'No deambula, pasa la mayor parte de las horas diurnas sentado en silla o silla de ruedas, dependiente para trasladarse.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Camina con ayuda',
        descripcion: 'Capaz de deambular distancias cortas pero requiere asistencia física de otra persona o apoyo de andadera/bastón.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Camina',
        descripcion: 'Deambula con total independencia dentro y fuera de su habitación sin requerir supervisión continua.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'MOVILIDAD',
    numero: 4,
    titulo: 'Movilidad',
    definicion: 'Capacidad para cambiar y controlar la postura del cuerpo de manera autónoma.',
    opciones: [
      {
        valor: 1,
        titulo: 'Inmóvil',
        descripcion: 'Incapaz de realizar el menor cambio de posición en cama o silla sin asistencia de cuidadores o personal.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Muy limitada',
        descripcion: 'Solo realiza pequeños movimientos corporales o de extremidades, pero no puede realizar cambios posturales completos por sí mismo.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Limitada ligeramente',
        descripcion: 'Efectúa cambios frecuentes de postura por iniciativa propia, aunque con lentitud o leve esfuerzo.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'Completa',
        descripcion: 'Control postural íntegro, cambia de posición frecuentemente y con soltura sin experimentar restricción.',
        conRiesgo: false,
      },
    ],
  },
  {
    id: 'INCONTINENCIA',
    numero: 5,
    titulo: 'Incontinencia',
    definicion: 'Control esfinteriano urinario y fecal, factor crítico para la integridad dérmica ante la maceración.',
    opciones: [
      {
        valor: 1,
        titulo: 'Doble incontinencia',
        descripcion: 'Pérdida habitual e incontrolada tanto de orina como de heces, exposición continua a enzimas y humedad.',
        conRiesgo: true,
      },
      {
        valor: 2,
        titulo: 'Usualmente urinaria',
        descripcion: 'Pérdida frecuente o constante de control vesical / paciente portador de sonda urinaria con fugas o pañal húmedo constante.',
        conRiesgo: true,
      },
      {
        valor: 3,
        titulo: 'Ocasional',
        descripcion: 'Episodios aislados o esporádicos de pérdida de orina (1 a 2 veces por semana) o incontinencia de esfuerzo leve.',
        conRiesgo: false,
      },
      {
        valor: 4,
        titulo: 'No hay (Ninguna)',
        descripcion: 'Control perfecto y voluntario de ambos esfínteres (urinario y rectal), sin episodios de fuga.',
        conRiesgo: false,
      },
    ],
  },
];

