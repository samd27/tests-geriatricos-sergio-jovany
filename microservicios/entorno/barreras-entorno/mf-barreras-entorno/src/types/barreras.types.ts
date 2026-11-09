export interface PreguntaConfig {
  id: string;
  texto: string;
  condicion?: (respuestas: Record<string, number>) => boolean;
  notaPlaceholder?: string;
}

export interface DimensionClinica {
  id: string;
  titulo: string;
  icono: string;
  descripcion: string;
  preguntas: PreguntaConfig[];
}

export interface RespuestaPayload {
  seccion: string;
  valor: number; // 1 = Sí, 0 = No, -1 = No Aplica
  nota?: string;
}

export interface TestPayload {
  idPaciente: string;
  fechaCreacion: string;
  otrasBarreras?: string;
  respuestas: RespuestaPayload[];
}

export interface ResultadoDetalle {
  barrerasMovilidadDomicilio: boolean;
  barrerasMovilidadExterior: boolean;
  barrerasMovilidadTransporte: boolean;
  barrerasActividadFisica: 'PRESENCIA' | 'AUSENCIA';
  barrerasDispositivosAuxiliares: 'PRESENCIA' | 'AUSENCIA';
  barrerasParticipacionSocial: 'PRESENCIA' | 'AUSENCIA';
  otrasBarreras: string;
}

export interface PreviewResponse {
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
}

export interface OperationResponse {
  status: string;
  operation_id: string;
  analisis?: PreviewResponse;
}

export interface TrackResponse {
  status: 'received' | 'processing' | 'done' | 'failed';
  error: string | null;
  operation_id: string;
  idTest: number | null;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItem {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  fechaCreacion: string;
  interpretacion: string;
  barrerasMovilidadDomicilio: boolean;
  barrerasMovilidadExterior: boolean;
  barrerasMovilidadTransporte: boolean;
  barrerasActividadFisica: string;
  barrerasDispositivosAuxiliares: string;
}

export interface TestDetalleResponse {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
  respuestas: {
    seccion: string;
    valor: number;
    nota?: string;
  }[];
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
