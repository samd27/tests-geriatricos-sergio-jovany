export type NivelRiesgoCarg =
  | 'BAJO_RIESGO'
  | 'RIESGO_MODERADO'
  | 'ALTO_RIESGO';

export interface RespuestaItem {
  seccion: string;
  valor: number;
  nota?: string | null;
}

export interface ResultadoDetalle {
  puntuacionTotal: number;
  dominiosComprometidos: number;
  nivelRiesgo: NivelRiesgoCarg;
  numCaidas: number;
  tiempoMarcha: number;
  puntajeMiniCog: number;
  puntajeGds5: number;
  puntajeApoyoSocial: number;
  puntajeAnsiedad: number;
  numComorbilidades: number;
  alertas: string[];
  dominiosDetalle: Record<string, boolean>;
  edad?: number;
  observaciones?: string;
}

export interface PreviewResponse {
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
}

export interface TestPayload {
  idPaciente: string;
  idGeriatra?: string;
  fechaCreacion: string;
  edad?: number;
  observaciones?: string;
  respuestas: RespuestaItem[];
}

export interface OperationResponse {
  status: string;
  operation_id: string;
  analisis: PreviewResponse;
}

export interface TrackResponse {
  status: string;
  error?: string;
  operation_id: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItem {
  idTest: number;
  folio: string;
  numeroEvaluacion: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  dominiosComprometidos: number;
  nivelRiesgo: NivelRiesgoCarg;
  interpretacion: string;
}

export interface TestDetalleResponse {
  idTest: number;
  folio: string;
  numeroEvaluacion: number;
  tipoTest: string;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  dominiosComprometidos: number;
  nivelRiesgo: NivelRiesgoCarg;
  edad?: number;
  interpretacion: string;
  descripcion: string;
  observaciones?: string;
  resultado: ResultadoDetalle;
  respuestas: RespuestaItem[];
}

export interface PacienteInfo {
  uidPaciente: string;
  idPacienteLocal: number;
  tieneHistorial: boolean;
  totalTests: number;
}

export interface PacienteDemografico {
  idPaciente: string;
  nombreCompleto: string;
  edad: number;
  sexo: string;
  fechaNacimiento: string;
}

export interface OpcionRespuesta {
  valor: number;
  etiqueta: string;
  descripcion?: string;
}

export interface PreguntaCargConfig {
  id: string;
  numero: number | string;
  codigo: string;
  bloque: 'paciente' | 'proveedor';
  categoria: string;
  titulo: string;
  instruccion?: string;
  tipo: 'single' | 'number' | 'special_marcha' | 'special_minicog';
  opciones: OpcionRespuesta[];
  placeholderEspecificar?: string;
  condicionVisible?: (respuestas: Record<string, number>) => boolean;
}
