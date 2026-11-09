export type TipoAntropometria = 'F1_IMC' | 'F2_PANTORRILLA';

export interface PacienteMockData {
  id: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  edad: number;
  peso: number;
  estatura: number;
  updatedAt?: string;
}

export interface OpcionPregunta {
  valor: number;
  texto: string;
  subtexto?: string;
}

export interface PreguntaConfig {
  id: string;
  letra: string;
  titulo: string;
  descripcion?: string;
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
  tipoF: TipoAntropometria;
  pesoKg?: number;
  tallaM?: number;
  circunferenciaPantorrillaCm?: number;
  observaciones?: string;
  respuestas: RespuestaItem[];
}

export interface ResultadoDetalle {
  puntajeA: number;
  puntajeB: number;
  puntajeC: number;
  puntajeD: number;
  puntajeE: number;
  tipoF: TipoAntropometria;
  puntajeF: number;
  pesoKg?: number;
  tallaM?: number;
  imc?: number;
  circunferenciaPantorrillaCm?: number;
  puntuacionTotal: number;
  categoriaNutricional: 'NORMAL' | 'RIESGO_DESNUTRICION' | 'DESNUTRICION';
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
  estado?: 'received' | 'processing' | 'done' | 'failed' | string;
  status?: 'received' | 'processing' | 'done' | 'failed' | string;
  error?: string;
  operation_id: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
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
  categoriaNutricional: 'NORMAL' | 'RIESGO_DESNUTRICION' | 'DESNUTRICION';
  interpretacion: string;
  descripcion: string;
  resultado: ResultadoDetalle;
  respuestas: RespuestaItem[];
}

export interface HistorialItem {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  categoriaNutricional: 'NORMAL' | 'RIESGO_DESNUTRICION' | 'DESNUTRICION';
  interpretacion: string;
}
