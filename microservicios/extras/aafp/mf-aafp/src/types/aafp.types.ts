export type NivelRiesgoSocial = 'SIN_RIESGO' | 'RIESGO_MODERADO' | 'ALTO_RIESGO';

export interface OpcionRespuestaAafp {
  valor: number | string;
  etiqueta: string;
  descripcion?: string;
  conRiesgo?: boolean;
  esExcluyente?: boolean;
}

export interface PreguntaAafpConfig {
  id: string;
  numero: number;
  codigo: string;
  dimension: string;
  titulo: string;
  instruccion?: string;
  tipo: 'single' | 'multiple';
  opciones: OpcionRespuestaAafp[];
}

export interface ResultadoClinicoAafp {
  totalNecesidadesSociales: number; // 0 a 9
  puntuacionHits: number;          // 4 a 20
  deseaAsistencia: boolean;
  necesidadesPorDimension: Record<string, boolean>;
  respuestasPorPregunta?: Record<string, any>;
  nivelRiesgo: NivelRiesgoSocial;
  clasificacionClinica: string;
  descripcionClinica: string;
  observaciones?: string;
}

export interface AafpRequestDTO {
  idPaciente: string;
  idGeriatra: string;
  respuestas: Record<string, any>;
  observaciones?: string;
}

export interface AafpPreviewResponseDTO {
  resultado: ResultadoClinicoAafp;
  interpretacion: string;
  descripcion: string;
}

export interface OperationResponseDTO {
  estado: string;
  idOperacion: string;
  analisis: AafpPreviewResponseDTO;
}

export interface OperationStatusResponseDTO {
  estado: 'received' | 'processing' | 'done' | 'failed';
  error?: string;
  idOperacion: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItemDTO {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  totalNecesidadesSociales: number;
  puntuacionHits: number;
  deseaAsistencia: boolean;
  nivelRiesgo: NivelRiesgoSocial;
  clasificacionClinica: string;
  descripcionClinica?: string;
}

export interface TestDetalleResponseDTO {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  totalNecesidadesSociales: number;
  puntuacionHits: number;
  deseaAsistencia: boolean;
  nivelRiesgo: NivelRiesgoSocial;
  clasificacionClinica: string;
  descripcionClinica?: string;
  observaciones?: string;
  respuestas?: Record<string, any>;
  necesidadesPorDimension?: Record<string, boolean>;
}

export interface PacienteData {
  id: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  edad: number;
}
