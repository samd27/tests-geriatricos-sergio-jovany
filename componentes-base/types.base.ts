/**
 * Tipos e interfaces estándar base para microfrontends de tests geriátricos (INGER).
 * Cada nuevo microfrontend debe replicar esta estructura de tipos adaptando las opciones clínicas.
 */

export interface OpcionCriterioBase {
  valor: number | string;
  titulo: string;
  descripcion?: string;
  conRiesgo?: boolean;
}

export interface CriterioConfigBase {
  id: string;
  numero: number | string;
  titulo: string;
  definicion?: string;
  opciones: OpcionCriterioBase[];
}

export interface RespuestaItemBase {
  seccion: string;
  valor: number | string;
  nota?: string;
}

export interface ResultadoDetalleBase {
  puntuacionTotal: number;
  nivelRiesgo: string;
  puntajesPorCriterio?: Record<string, number>;
  riesgoPorCriterio?: Record<string, string>;
  edad?: number;
  observaciones?: string;
}

export interface PreviewResponseBase {
  resultado: ResultadoDetalleBase;
  interpretacion?: string;
  descripcion?: string;
}

export interface OperationResponseBase {
  estado: string;
  idOperacion: string;
  analisis: PreviewResponseBase;
}

export interface TrackResponseBase {
  estado: 'received' | 'processing' | 'done' | 'failed';
  error?: string;
  idOperacion: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItemBase {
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

export interface TestDetalleResponseBase {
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
  resultado?: ResultadoDetalleBase;
  respuestas?: RespuestaItemBase[];
}

export interface PacienteMockDataBase {
  id: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  edad: number;
  sexo?: string;
  peso?: number;
  estatura?: number;
  updatedAt?: string;
}

