import { PreguntaAafpConfig } from '../types/aafp.types';

export const CATALOGO_PREGUNTAS_AAFP: PreguntaAafpConfig[] = [
  // 1. VIVIENDA - SITUACIÓN ACTUAL
  {
    id: 'P1',
    numero: 1,
    codigo: 'VIVIENDA_SITUACION',
    dimension: 'Vivienda',
    titulo: '¿Cuál es hoy su situación de vivienda?',
    instruccion: 'Seleccione la opción que mejor describa su condición habitacional actual.',
    tipo: 'single',
    opciones: [
      {
        valor: 1,
        etiqueta: 'No tengo una vivienda',
        descripcion: 'Me estoy quedando con otras personas, en un hotel, en un refugio, vivo en la calle, en una playa, en un automóvil, en un edificio abandonado, en una estación o en un parque.',
        conRiesgo: true,
      },
      {
        valor: 2,
        etiqueta: 'Hoy tengo vivienda, pero me preocupa perderla en el futuro',
        descripcion: 'Inseguridad o inestabilidad residencial percibida hacia el futuro.',
        conRiesgo: true,
      },
      {
        valor: 3,
        etiqueta: 'Tengo vivienda',
        descripcion: 'Vivienda segura, estable y permanente actualmente.',
        conRiesgo: false,
      },
    ],
  },

  // 2. VIVIENDA - CONDICIONES FÍSICAS
  {
    id: 'P2',
    numero: 2,
    codigo: 'VIVIENDA_PROBLEMAS',
    dimension: 'Vivienda',
    titulo: 'Piense en el lugar donde vive. ¿Tiene problemas con algo de lo siguiente?',
    instruccion: 'Marque todo lo que corresponda en su vivienda actual o seleccione "Nada de lo anterior".',
    tipo: 'multiple',
    opciones: [
      { valor: 'PLAGAS', etiqueta: 'Invasión de plagas', descripcion: 'Presencia de cucarachas, insectos, roedores u otros vectores', conRiesgo: true },
      { valor: 'MOHO', etiqueta: 'Moho', descripcion: 'Humedad visible u hongos en paredes, techos o baños', conRiesgo: true },
      { valor: 'PLOMO', etiqueta: 'Pintura o tuberías con plomo', descripcion: 'Riesgo ambiental o toxicidad por instalaciones antiguas', conRiesgo: true },
      { valor: 'CALEFACCION', etiqueta: 'Calefacción inadecuada', descripcion: 'Falla o ausencia de sistema de climatización en frío extremo', conRiesgo: true },
      { valor: 'COCINA', etiqueta: 'Horno o cocina que no funcionan', descripcion: 'Incapacidad de cocinar o almacenar alimentos en condiciones seguras', conRiesgo: true },
      { valor: 'DETECTORES_HUMO', etiqueta: 'Sin detectores de humo, o que no funcionan', descripcion: 'Ausencia o avería de sistemas de alerta contra incendios', conRiesgo: true },
      { valor: 'FUGAS_AGUA', etiqueta: 'Pérdidas de agua', descripcion: 'Fugas en cañerías, goteras continuas o anegamientos', conRiesgo: true },
      { valor: 'NINGUNA', etiqueta: 'Nada de lo anterior', descripcion: 'La vivienda no presenta ninguno de estos problemas de habitabilidad', conRiesgo: false, esExcluyente: true },
    ],
  },

  // 3. ALIMENTO - PREOCUPACIÓN
  {
    id: 'P3',
    numero: 3,
    codigo: 'ALIMENTO_PREOCUPACION',
    dimension: 'Alimentos',
    titulo: 'En los últimos 12 meses, ¿le preocupó que se le acabara la comida antes de conseguir dinero para comprar más?',
    instruccion: 'Indique con qué frecuencia ocurrió esta situación en el último año.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Verdadero a menudo', descripcion: 'Preocupación frecuente por falta de fondos para alimentos', conRiesgo: true },
      { valor: 2, etiqueta: 'Verdadero a veces', descripcion: 'Preocupación ocasional o intermitente por alimentos', conRiesgo: true },
      { valor: 3, etiqueta: 'Nunca verdadero', descripcion: 'Seguridad alimentaria; no hubo preocupación por comida', conRiesgo: false },
    ],
  },

  // 4. ALIMENTO - COMIDA INSUFICIENTE
  {
    id: 'P4',
    numero: 4,
    codigo: 'ALIMENTO_INSUFICIENTE',
    dimension: 'Alimentos',
    titulo: 'En los últimos 12 meses, ¿la comida que compró simplemente no duró y no tuvo dinero para comprar más?',
    instruccion: 'Indique la frecuencia con la que los alimentos fueron insuficientes por falta de dinero.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Verdadero a menudo', descripcion: 'Alimentos insuficientes de forma habitual en el hogar', conRiesgo: true },
      { valor: 2, etiqueta: 'Verdadero a veces', descripcion: 'Alimentos insuficientes en ocasiones puntuales', conRiesgo: true },
      { valor: 3, etiqueta: 'Nunca verdadero', descripcion: 'Alimentos suficientes durante todo el año', conRiesgo: false },
    ],
  },

  // 5. TRANSPORTE
  {
    id: 'P5',
    numero: 5,
    codigo: 'TRANSPORTE_BARRERAS',
    dimension: 'Transporte',
    titulo: 'En los últimos 12 meses, ¿la falta de transporte le ha impedido asistir a citas médicas, reuniones, trabajo o conseguir las cosas necesarias para la vida cotidiana?',
    instruccion: 'Marque todo lo que corresponda o seleccione "No".',
    tipo: 'multiple',
    opciones: [
      {
        valor: 'MEDICO',
        etiqueta: 'Sí, no me ha dejado concurrir a citas médicas ni tomar medicamentos',
        descripcion: 'Barrera de movilidad que compromete el acceso a salud o farmacoterapia',
        conRiesgo: true,
      },
      {
        valor: 'COTIDIANO',
        etiqueta: 'Sí, no me ha dejado concurrir al trabajo, citas o reuniones que no sean médicas, ni tomar cosas que necesito',
        descripcion: 'Barrera de movilidad para actividades cotidianas, compras esenciales o trabajo',
        conRiesgo: true,
      },
      {
        valor: 'NO',
        etiqueta: 'No',
        descripcion: 'Dispone de transporte propio, público o familiar adecuado',
        conRiesgo: false,
        esExcluyente: true,
      },
    ],
  },

  // 6. SERVICIOS BÁSICOS
  {
    id: 'P6',
    numero: 6,
    codigo: 'SERVICIOS_CORTE',
    dimension: 'Servicios Públicos',
    titulo: 'En los últimos 12 meses, ¿las empresas de electricidad, gas, petróleo o agua han amenazado con cortar los servicios en su hogar?',
    instruccion: 'Indique si ha existido intimación o suspensión de servicios domiciliarios.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Sí', descripcion: 'Ha recibido notificaciones o advertencias de corte por adeudos', conRiesgo: true },
      { valor: 2, etiqueta: 'No', descripcion: 'Servicios activos y al día sin amenazas de corte', conRiesgo: false },
      { valor: 3, etiqueta: 'Ya los cortaron', descripcion: 'Uno o más servicios básicos se encuentran suspendidos actualmente', conRiesgo: true },
    ],
  },

  // 7. CUIDADO DE NIÑOS / DEPENDIENTES
  {
    id: 'P7',
    numero: 7,
    codigo: 'CUIDADO_NINOS',
    dimension: 'Cuidado de Niños',
    titulo: '¿Los problemas para conseguir el cuidado de niños le han hecho difícil trabajar o estudiar?',
    instruccion: 'Indique si el cuidado infantil o de dependientes menores representa un obstáculo.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Sí', descripcion: 'La dificultad para el cuidado infantil interfiere en actividades laborales o formativas', conRiesgo: true },
      { valor: 2, etiqueta: 'No', descripcion: 'Tiene resuelto el cuidado infantil o no interfiere en su desempeño', conRiesgo: false },
      { valor: 3, etiqueta: 'No aplica / No tengo menores a cargo', descripcion: 'No tiene niños ni menores bajo su cuidado directo', conRiesgo: false },
    ],
  },

  // 8. EMPLEO
  {
    id: 'P8',
    numero: 8,
    codigo: 'EMPLEO',
    dimension: 'Empleo',
    titulo: '¿Tiene un empleo?',
    instruccion: 'Indique si cuenta con actividad laboral remunerada actualmente.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Sí', descripcion: 'Cuenta con empleo activo', conRiesgo: false },
      { valor: 2, etiqueta: 'No', descripcion: 'No cuenta con empleo remunerado actualmente', conRiesgo: true },
    ],
  },

  // 9. EDUCACIÓN
  {
    id: 'P9',
    numero: 9,
    codigo: 'EDUCACION',
    dimension: 'Educación',
    titulo: '¿Tiene un título de escuela secundaria?',
    instruccion: 'Indique si concluyó sus estudios de nivel secundaria o equivalente.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Sí', descripcion: 'Cuenta con certificado o título de secundaria concluida', conRiesgo: false },
      { valor: 2, etiqueta: 'No', descripcion: 'No completó el nivel escolar secundario', conRiesgo: true },
    ],
  },

  // 10. FINANZAS
  {
    id: 'P10',
    numero: 10,
    codigo: 'FINANZAS_CUENTAS',
    dimension: 'Finanzas',
    titulo: '¿Con qué frecuencia lo describe esta afirmación? "No tengo suficiente dinero para pagar mis cuentas":',
    instruccion: 'Indique la frecuencia de insuficiencia económica para cubrir gastos mensuales.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Nunca', descripcion: 'Solvencia adecuada para cubrir todos los gastos', conRiesgo: false },
      { valor: 2, etiqueta: 'Pocas veces', descripcion: 'Rara vez presenta dificultades para pagar cuentas', conRiesgo: false },
      { valor: 3, etiqueta: 'A veces', descripcion: 'Dificultades ocasionales para solventar compromisos económicos', conRiesgo: true },
      { valor: 4, etiqueta: 'A menudo', descripcion: 'Dificultades frecuentes para cubrir gastos indispensables', conRiesgo: true },
      { valor: 5, etiqueta: 'Siempre', descripcion: 'Insuficiencia crónica de recursos para pagar cuentas', conRiesgo: true },
    ],
  },

  // 11. SEGURIDAD PERSONAL - DAÑO FÍSICO
  {
    id: 'P11',
    numero: 11,
    codigo: 'SEGURIDAD_FISICA',
    dimension: 'Seguridad Personal',
    titulo: '¿Con qué frecuencia alguien, incluida su familia, lo lastima físicamente?',
    instruccion: 'Escala HITS de detección de violencia interpersonal (1 a 5 puntos).',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Nunca (1)', descripcion: '1 punto · Sin agresiones físicas recibidas', conRiesgo: false },
      { valor: 2, etiqueta: 'Pocas veces (2)', descripcion: '2 puntos · Episodios raros o esporádicos', conRiesgo: true },
      { valor: 3, etiqueta: 'A veces (3)', descripcion: '3 puntos · Ocurrencia ocasional', conRiesgo: true },
      { valor: 4, etiqueta: 'Con bastante frecuencia (4)', descripcion: '4 puntos · Agresiones recurrentes', conRiesgo: true },
      { valor: 5, etiqueta: 'A menudo (5)', descripcion: '5 puntos · Agresiones continuas o sistemáticas', conRiesgo: true },
    ],
  },

  // 12. SEGURIDAD PERSONAL - INSULTOS O DESPRECIO
  {
    id: 'P12',
    numero: 12,
    codigo: 'SEGURIDAD_DESPRECIO',
    dimension: 'Seguridad Personal',
    titulo: '¿Con qué frecuencia alguien, incluida su familia, lo insulta o lo desprecia?',
    instruccion: 'Escala HITS de detección de violencia interpersonal (1 a 5 puntos).',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Nunca (1)', descripcion: '1 punto · Trato digno sin insultos ni humillaciones', conRiesgo: false },
      { valor: 2, etiqueta: 'Pocas veces (2)', descripcion: '2 puntos · Desprecio o insultos esporádicos', conRiesgo: true },
      { valor: 3, etiqueta: 'A veces (3)', descripcion: '3 puntos · Desprecio o insultos ocasionales', conRiesgo: true },
      { valor: 4, etiqueta: 'Con bastante frecuencia (4)', descripcion: '4 puntos · Desprecio o insultos reiterados', conRiesgo: true },
      { valor: 5, etiqueta: 'A menudo (5)', descripcion: '5 puntos · Humillación continua o habitual', conRiesgo: true },
    ],
  },

  // 13. SEGURIDAD PERSONAL - AMENAZAS
  {
    id: 'P13',
    numero: 13,
    codigo: 'SEGURIDAD_AMENAZAS',
    dimension: 'Seguridad Personal',
    titulo: '¿Con qué frecuencia alguien, incluida su familia, amenaza con lastimarlo?',
    instruccion: 'Escala HITS de detección de violencia interpersonal (1 a 5 puntos).',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Nunca (1)', descripcion: '1 punto · Ausencia de amenazas a su integridad', conRiesgo: false },
      { valor: 2, etiqueta: 'Pocas veces (2)', descripcion: '2 puntos · Amenazas esporádicas', conRiesgo: true },
      { valor: 3, etiqueta: 'A veces (3)', descripcion: '3 puntos · Amenazas ocasionales', conRiesgo: true },
      { valor: 4, etiqueta: 'Con bastante frecuencia (4)', descripcion: '4 puntos · Amenazas recurrentes', conRiesgo: true },
      { valor: 5, etiqueta: 'A menudo (5)', descripcion: '5 puntos · Amenazas continuas', conRiesgo: true },
    ],
  },

  // 14. SEGURIDAD PERSONAL - GRITOS O INSULTOS
  {
    id: 'P14',
    numero: 14,
    codigo: 'SEGURIDAD_GRITOS',
    dimension: 'Seguridad Personal',
    titulo: '¿Con qué frecuencia alguien, incluida su familia, le grita o lo insulta?',
    instruccion: 'Escala HITS de detección de violencia interpersonal (1 a 5 puntos).',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Nunca (1)', descripcion: '1 punto · Sin agresiones verbales', conRiesgo: false },
      { valor: 2, etiqueta: 'Pocas veces (2)', descripcion: '2 puntos · Gritos o insultos esporádicos', conRiesgo: true },
      { valor: 3, etiqueta: 'A veces (3)', descripcion: '3 puntos · Gritos o insultos ocasionales', conRiesgo: true },
      { valor: 4, etiqueta: 'Con bastante frecuencia (4)', descripcion: '4 puntos · Gritos o insultos frecuentes', conRiesgo: true },
      { valor: 5, etiqueta: 'A menudo (5)', descripcion: '5 puntos · Violencia verbal cotidiana', conRiesgo: true },
    ],
  },

  // 15. ASISTENCIA Y VINCULACIÓN
  {
    id: 'P15',
    numero: 15,
    codigo: 'ASISTENCIA',
    dimension: 'Asistencia',
    titulo: '¿Le gustaría obtener ayuda con alguna de estas necesidades?',
    instruccion: 'Indique si la persona mayor o su cuidador solicitan vinculación con redes de apoyo social.',
    tipo: 'single',
    opciones: [
      { valor: 1, etiqueta: 'Sí', descripcion: 'Solicita orientación asistencial o derivación comunitaria', conRiesgo: false },
      { valor: 2, etiqueta: 'No', descripcion: 'No requiere ni solicita ayuda externa en este momento', conRiesgo: false },
    ],
  },
];
