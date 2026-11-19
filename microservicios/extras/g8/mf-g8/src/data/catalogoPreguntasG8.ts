import { PreguntaG8Config } from '../types/g8.types';

export const CATALOGO_PREGUNTAS_G8: PreguntaG8Config[] = [
  {
    id: 'p1_edad',
    numero: 1,
    codigo: 'EDAD',
    titulo: 'Edad del paciente',
    instruccion: 'Seleccione el rango de edad correspondiente a la persona mayor evaluada.',
    opciones: [
      { valor: 0, etiqueta: '> 85 años', descripcion: 'Mayor de 85 años cumplidos (0 pts)' },
      { valor: 1, etiqueta: '80 - 85 años', descripcion: 'Entre 80 y 85 años de edad (1 pt)' },
      { valor: 2, etiqueta: '< 80 años', descripcion: 'Menor de 80 años de edad (2 pts)' },
    ],
  },
  {
    id: 'p2_ingesta',
    numero: 2,
    codigo: 'INGESTA',
    titulo: '¿Ha comido menos por falta de apetito, problemas digestivos, dificultades de masticación o deglución en los últimos 3 meses?',
    instruccion: 'Evalúa la reducción de la ingesta dietética en el último trimestre.',
    opciones: [
      { valor: 0, etiqueta: 'Ha comido mucho menos', descripcion: 'Disminución severa o notable de la ingesta (0 pts)' },
      { valor: 1, etiqueta: 'Ha comido menos', descripcion: 'Disminución moderada de la ingesta (1 pt)' },
      { valor: 2, etiqueta: 'Ha comido igual', descripcion: 'Sin cambios en el apetito ni la ingesta habitual (2 pts)' },
    ],
  },
  {
    id: 'p3_peso',
    numero: 3,
    codigo: 'PERDIDA_PESO',
    titulo: 'Pérdida reciente de peso (< 3 meses)',
    instruccion: 'Indique la magnitud de la pérdida de peso corporal involuntaria en los últimos 3 meses.',
    opciones: [
      { valor: 0, etiqueta: 'Pérdida de peso > 3 kg', descripcion: 'Pérdida ponderal mayor a 3 kilogramos (0 pts)' },
      { valor: 1, etiqueta: 'No lo sabe', descripcion: 'Desconoce si ha perdido peso o no hay registro (1 pt)' },
      { valor: 2, etiqueta: 'Pérdida de peso entre 1 y 3 kg', descripcion: 'Pérdida ponderal leve de 1 a 3 kilogramos (2 pts)' },
      { valor: 3, etiqueta: 'No ha habido pérdida de peso', descripcion: 'Peso estable o aumento de peso (3 pts)' },
    ],
  },
  {
    id: 'p4_movilidad',
    numero: 4,
    codigo: 'MOVILIDAD',
    titulo: 'Movilidad',
    instruccion: 'Capacidad de desplazamiento funcional habitual del paciente.',
    opciones: [
      { valor: 0, etiqueta: 'De la cama al sillón', descripcion: 'Encamado o confinado al sillón la mayor parte del tiempo (0 pts)' },
      { valor: 1, etiqueta: 'Autonomía en el interior del domicilio', descripcion: 'Se desplaza dentro de su casa pero no sale al exterior (1 pt)' },
      { valor: 2, etiqueta: 'Sale del domicilio', descripcion: 'Capaz de salir de la vivienda de forma autónoma o habitual (2 pts)' },
    ],
  },
  {
    id: 'p5_neuropsicologico',
    numero: 5,
    codigo: 'NEUROPSICOLOGICO',
    titulo: 'Problemas neuropsicológicos',
    instruccion: 'Presencia o antecedentes de deterioro cognitivo, demencia o trastorno depresivo.',
    opciones: [
      { valor: 0, etiqueta: 'Demencia o depresión grave', descripcion: 'Deterioro cognitivo severo o trastorno depresivo mayor diagnosticado (0 pts)' },
      { valor: 1, etiqueta: 'Demencia leve', descripcion: 'Deterioro cognitivo leve o quejas mnésicas moderadas (1 pt)' },
      { valor: 2, etiqueta: 'Sin problemas psicológicos', descripcion: 'Estado cognitivo y anímico preservado (2 pts)' },
    ],
  },
  {
    id: 'p6_imc',
    numero: 6,
    codigo: 'IMC',
    titulo: 'Índice de masa corporal (IMC) = peso en kg / (talla en m)²',
    instruccion: 'Clasificación antropométrica del estado nutricional.',
    opciones: [
      { valor: 0, etiqueta: 'IMC < 19', descripcion: 'Desnutrición o bajo peso evidente (< 19 kg/m²) (0 pts)' },
      { valor: 1, etiqueta: 'IMC 19 a < 21', descripcion: 'Riesgo nutricional o peso bajo (19 a 20.9 kg/m²) (1 pt)' },
      { valor: 2, etiqueta: 'IMC 21 a < 23', descripcion: 'Rango límite aceptable (21 a 22.9 kg/m²) (2 pts)' },
      { valor: 3, etiqueta: 'IMC ≥ 23', descripcion: 'Peso normal o sobrepeso protector en el adulto mayor (≥ 23 kg/m²) (3 pts)' },
    ],
  },
  {
    id: 'p7_medicamentos',
    numero: 7,
    codigo: 'MEDICAMENTOS',
    titulo: '¿Toma más de 3 medicamentos al día?',
    instruccion: 'Presencia de polifarmacia cotidiana (prescritos y no prescritos).',
    opciones: [
      { valor: 0, etiqueta: 'Sí', descripcion: 'Polifarmacia activa: toma más de 3 fármacos al día (0 pts)' },
      { valor: 1, etiqueta: 'No', descripcion: 'Toma 3 o menos medicamentos al día (1 pt)' },
    ],
  },
  {
    id: 'p8_autopercepcion',
    numero: 8,
    codigo: 'AUTOPERCEPCION',
    titulo: 'En comparación con las personas de su edad, ¿cómo encuentra el paciente su estado de salud?',
    instruccion: 'Autopercepción subjetiva del estado general de salud frente a sus pares etarios.',
    opciones: [
      { valor: 0.0, etiqueta: 'Peor', descripcion: 'Percibe su salud significativamente peor que la de otros coetáneos (0.0 pts)' },
      { valor: 0.5, etiqueta: 'No lo sabe', descripcion: 'Duda o no sabe comparar su estado de salud (0.5 pts)' },
      { valor: 1.0, etiqueta: 'Igual', descripcion: 'Percibe su salud similar o promedio a las personas de su edad (1.0 pt)' },
      { valor: 2.0, etiqueta: 'Mejor', descripcion: 'Percibe su salud notablemente mejor que sus pares (2.0 pts)' },
    ],
  },
];
