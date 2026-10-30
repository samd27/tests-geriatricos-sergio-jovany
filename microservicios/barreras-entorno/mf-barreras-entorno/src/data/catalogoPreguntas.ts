import { DimensionClinica } from '../types/barreras.types';

export const CATALOGO_DIMENSIONES: DimensionClinica[] = [
  {
    id: 'domicilio',
    titulo: '1. Movilidad dentro de su domicilio',
    icono: 'Home',
    descripcion: 'Espacio físico y adaptaciones requeridas dentro de la vivienda habitual.',
    preguntas: [
      {
        id: 'DOM_ESPACIO_SUFICIENTE',
        texto: '¿En su hogar existe el espacio suficiente para permitir su libre movimiento?',
      },
      {
        id: 'DOM_VIVIENDA_ADAPTADA',
        texto: 'De acuerdo a su condición de salud, ¿su vivienda está adaptada para una persona mayor (superficies lisas, pasillos anchos, cocinas acordes)?',
      },
      {
        id: 'DOM_VIVIENDA_IDONEA',
        texto: '¿Considera que su vivienda es la idónea de acuerdo a su condición de salud?',
      },
      {
        id: 'DOM_EQUIPAMIENTO_DISP',
        texto: '¿El equipamiento para modificar su vivienda está disponible?',
        condicion: (r) => r['DOM_VIVIENDA_IDONEA'] === 0,
      },
      {
        id: 'DOM_POSIBILIDAD_CAMBIO',
        texto: '¿Está usted en posibilidades de cambiar a una vivienda mejor adaptada de acuerdo a su condición de salud?',
        condicion: (r) => r['DOM_VIVIENDA_IDONEA'] === 0,
      },
    ],
  },
  {
    id: 'exterior',
    titulo: '2. Movilidad fuera de su domicilio',
    icono: 'Footprints',
    descripcion: 'Caminabilidad, aceras, barreras urbanas y accesibilidad pública.',
    preguntas: [
      {
        id: 'EXT_TRASLADO_SIN_PROBLEMAS',
        texto: 'Cuando usted sale del hogar, ¿considera que puede realizar su traslado sin problemas?',
      },
      {
        id: 'EXT_PEATONES_LIBRE',
        texto: '¿El camino para los peatones está libre de obstrucciones?',
      },
      {
        id: 'EXT_ACERAS_MANTENIMIENTO',
        texto: 'En su comunidad, ¿las aceras presentan un correcto mantenimiento?',
      },
      {
        id: 'EXT_ACERAS_LIBRES',
        texto: 'En su comunidad, ¿las aceras están libres de obstrucciones (vendedores ambulantes, vehículos, árboles)?',
      },
      {
        id: 'EXT_TRANSITO_RESPETO',
        texto: '¿Usted considera que las normas y reglas de tránsito se respetan?',
      },
      {
        id: 'EXT_EDIFICIOS_ACCESIBLES',
        texto: '¿Los edificios públicos que usted visita son accesibles?',
      },
    ],
  },
  {
    id: 'actividad_fisica',
    titulo: '3. Barreras para la actividad física',
    icono: 'Activity',
    descripcion: 'Seguridad vial, instalaciones, tiempo y prescripción médica de ejercicio.',
    preguntas: [
      {
        id: 'ACT_REALIZA_ACTIVIDAD',
        texto: '¿Usted realiza actividad física en la comunidad y/o en el hogar?',
      },
      {
        id: 'ACT_INTERES',
        texto: '¿Usted se encuentra interesado en realizar actividad física?',
      },
      {
        id: 'ACT_SALUD_PERMITE',
        texto: '¿Considera que su situación de salud le permite realizar actividad física?',
      },
      {
        id: 'ACT_COMUNIDAD_PROMUEVE',
        texto: '¿En su comunidad se promueve la actividad física?',
      },
      {
        id: 'ACT_INSTALACIONES_ADECUADAS',
        texto: '¿Considera que las instalaciones para actividad física en su comunidad toman en cuenta las necesidades de personas mayores?',
        condicion: (r) => r['ACT_COMUNIDAD_PROMUEVE'] === 1,
      },
      {
        id: 'ACT_COMUNIDAD_SEGURA',
        texto: '¿Considera que su comunidad es segura para realizar actividad física?',
        condicion: (r) => r['ACT_COMUNIDAD_PROMUEVE'] === 1,
      },
      {
        id: 'ACT_FLUJO_VEHICULAR',
        texto: '¿Considera que el flujo vehicular en su colonia le permite realizar actividad física?',
      },
      {
        id: 'ACT_TIEMPO',
        texto: '¿Tiene usted el tiempo para realizar actividad física?',
      },
      {
        id: 'ACT_SABE_INICIAR',
        texto: '¿Sabe usted cómo iniciar un programa seguro de actividad física en casa?',
      },
      {
        id: 'ACT_TRABAJO_PROMUEVE',
        texto: 'En caso de laborar, ¿en su lugar de trabajo se promueve la actividad física?',
      },
      {
        id: 'ACT_REALIZA_EN_TRABAJO',
        texto: '¿Usted realiza actividad física en su trabajo?',
        condicion: (r) => r['ACT_TRABAJO_PROMUEVE'] === 1,
      },
      {
        id: 'ACT_PRESCRIPCION_MEDICA',
        texto: 'Cuando ha acudido a consulta, ¿le han prescrito realizar actividad física?',
      },
    ],
  },
  {
    id: 'social',
    titulo: '4. Barreras para la participación social',
    icono: 'Users',
    descripcion: 'Lugares de encuentro, actividades recreativas y lazos comunitarios.',
    preguntas: [
      {
        id: 'SOC_LUGARES_ENCUENTRO',
        texto: '¿Conoce lugares de encuentro que incluyan a personas mayores en su comunidad (centros recreativos, bibliotecas, parques)?',
      },
      {
        id: 'SOC_ACTIVIDADES_COMUNIDAD',
        texto: '¿Los sectores público y privado realizan actividades de participación para adultos mayores en su comunidad?',
      },
      {
        id: 'SOC_PARTICIPA_ACTIVIDADES',
        texto: '¿Usted participa en actividades comunitarias (recreación, físicas, sociales o espirituales)?',
      },
      {
        id: 'SOC_UBICACION_CONVENIENTE',
        texto: '¿Considera que la ubicación es conveniente para usted?',
      },
      {
        id: 'SOC_HORARIO_CONVENIENTE',
        texto: '¿Considera que el horario es conveniente?',
      },
      {
        id: 'SOC_ADMISION_ABIERTA',
        texto: '¿La admisión para participantes es abierta?',
      },
      {
        id: 'SOC_PRECIO_PROBLEMA',
        texto: '¿El precio para participar constituye algún problema para usted?',
      },
      {
        id: 'SOC_CONOCE_GAMA',
        texto: '¿Conoce usted la gama de actividades que puede realizar en su comunidad?',
      },
      {
        id: 'SOC_TIENE_INTERES',
        texto: '¿Tiene interés en llevarlas a cabo?',
      },
      {
        id: 'SOC_DIFERENTES_EDADES',
        texto: '¿Considera que las actividades alientan y estimulan la participación de personas de diferentes edades?',
      },
      {
        id: 'SOC_USO_COMPARTIDO',
        texto: '¿Las instalaciones de dichos lugares promueven el uso compartido para distintas edades?',
      },
      {
        id: 'SOC_ACERCAMIENTO_VECINOS',
        texto: '¿Los lugares y actividades locales promueven el acercamiento e intercambio vecinal?',
      },
    ],
  },
  {
    id: 'transporte',
    titulo: '5. Barreras para la movilidad en el transporte',
    icono: 'Bus',
    descripcion: 'Costo, accesibilidad de unidades, paradas seguras y trato del conductor.',
    preguntas: [
      {
        id: 'TRA_PRECIO_ACCESIBLE',
        texto: '¿El transporte público es accesible en cuanto a precio?',
      },
      {
        id: 'TRA_CONFIABLE_FRECUENTE',
        texto: '¿Considera que el transporte público es confiable y frecuente?',
      },
      {
        id: 'TRA_RUTAS_ADECUADAS',
        texto: '¿Considera que las rutas de transporte son adecuadas a sus necesidades?',
      },
      {
        id: 'TRA_VEHICULOS_ACCESIBLES',
        texto: 'De acuerdo a su condición de salud, ¿considera que los vehículos son accesibles?',
      },
      {
        id: 'TRA_PARADAS_ADECUADAS',
        texto: '¿Considera que las paradas del transporte son adecuadas?',
      },
      {
        id: 'TRA_CONDUCTOR_ACTITUD',
        texto: '¿Considera usted que la actitud del conductor al manejar es la correcta?',
      },
      {
        id: 'TRA_CAMINOS_ESTADO',
        texto: '¿Considera que los caminos en su comunidad presentan buen estado de conservación?',
      },
    ],
  },
  {
    id: 'auxiliares',
    titulo: '6. Dispositivos auxiliares y ayudas técnicas',
    icono: 'ShieldAlert',
    descripcion: 'Prescripción, necesidad, tenencia y apoyo institucional para ayudas técnicas.',
    preguntas: [
      {
        id: 'AUX_PRESCRIPCION',
        texto: '¿Le han prescrito dispositivos auxiliares o ayudas técnicas?',
      },
      {
        id: 'AUX_REQUIERE',
        texto: '¿Usted considera que requiere de ellos?',
      },
      {
        id: 'AUX_DISPONE',
        texto: '¿Dispone de ellos?',
        condicion: (r) => r['AUX_PRESCRIPCION'] === 1 && r['AUX_REQUIERE'] === 1,
      },
      {
        id: 'AUX_GRATUITA_GOBIERNO',
        texto: '¿Se los han ofrecido de manera gratuita en alguna dependencia del gobierno?',
        condicion: (r) => r['AUX_PRESCRIPCION'] === 1 && r['AUX_REQUIERE'] === 1,
      },
      {
        id: 'AUX_ACUDIDO_OTRO_LUGAR',
        texto: '¿Ha acudido a algún otro lugar para que le apoyen con ellos?',
        condicion: (r) => r['AUX_PRESCRIPCION'] === 1 && r['AUX_REQUIERE'] === 1,
      },
    ],
  },
];

/**
 * Determina si la respuesta a una pregunta del instrumento EC0964 indica presencia de barrera.
 * La regla clínica estándar es: Responder "No" (0) a preguntas sobre accesibilidad/idoneidad
 * representa una barrera. En SOC_PRECIO_PROBLEMA, responder "Sí" (1) significa que el precio es una barrera.
 */
export const esPreguntaConBarrera = (preguntaId: string, valor: number | undefined): boolean => {
  if (valor === undefined || valor === -1) return false;
  if (preguntaId === 'SOC_PRECIO_PROBLEMA') {
    return valor === 1;
  }
  return valor === 0;
};
