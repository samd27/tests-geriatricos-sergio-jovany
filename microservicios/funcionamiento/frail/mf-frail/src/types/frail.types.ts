export interface OpcionCriterio {
  valor: number;
  titulo: string;
  descripcion?: string;
  conRiesgo?: boolean;
}

export interface CriterioConfig {
  id: string;
  numero: number;
  titulo: string;
  definicion?: string;
  opciones: OpcionCriterio[];
}

export interface RespuestaItem {
  seccion: string;
  valor: number;
  nota?: string;
}

export interface ResultadoDetalle {
  puntuacionTotal: number;
  nivelRiesgo: string;
  puntajesPorCriterio?: Record<string, number>;
  riesgoPorCriterio?: Record<string, string>;
  edad?: number;
  observaciones?: string;
}

export interface PreviewResponse {
  resultado: ResultadoDetalle;
  interpretacion?: string;
  descripcion?: string;
}

export interface OperationResponse {
  estado: string;
  idOperacion: string;
  analisis: PreviewResponse;
}

export interface TrackResponse {
  estado: 'received' | 'processing' | 'done' | 'failed';
  error?: string;
  idOperacion: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItem {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  nivelRiesgo: string;
  interpretacion?: string;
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
  nivelRiesgo: string;
  edad?: number;
  interpretacion?: string;
  descripcion?: string;
  observaciones?: string;
  resultado?: ResultadoDetalle;
  respuestas?: RespuestaItem[];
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

