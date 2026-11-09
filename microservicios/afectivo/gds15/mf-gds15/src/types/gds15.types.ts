export interface OpcionPregunta {
  valor: number;
  texto: string;
  subtexto?: string;
  esDepresion: boolean;
}

export interface PreguntaConfig {
  id: string;
  numero: number;
  titulo: string;
  descripcion?: string;
  invertida: boolean;
  opciones: OpcionPregunta[];
}

export interface RespuestaItem {
  seccion: string;
  valor: number;
  nota?: string;
}

export interface TestPayload {
  idPaciente: string;
  fechaCreacion: string;
  observaciones?: string;
  respuestas: RespuestaItem[];
}

export interface ResultadoDetalle {
  puntuacionTotal: number;
  categoriaDepresion: 'NORMAL' | 'SINTOMAS_DEPRESIVOS';
  puntajesPorItem?: Record<string, number>;
  observaciones?: string;
}

export interface PreviewResponse {
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
}

export interface OperationResponse {
  estado: string;
  operation_id: string;
  analisis?: PreviewResponse;
}

export interface TrackResponse {
  estado: string;
  error?: string;
  operation_id: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItem {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra?: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  categoriaDepresion: string;
  interpretacion: string;
}

export interface TestDetalleResponse {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  tipoTest: string;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  categoriaDepresion: string;
  interpretacion: string;
  descripcion: string;
  observaciones?: string;
  resultado?: ResultadoDetalle;
  respuestas: RespuestaItem[];
}

export interface PacienteInfo {
  idPaciente: string;
  idPacienteLocal?: number;
  tieneHistorial: boolean;
  totalTests: number;
  ultimoTest?: HistorialItem;
}

export interface PacienteMockData {
  id: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  edad: number;
  peso?: number;
  estatura?: number;
  updatedAt?: string;
}

