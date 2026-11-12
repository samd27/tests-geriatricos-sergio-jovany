export interface AfectacionDetalle {
  frecuencia?: number; // 1: Una vez, 2: Pocas veces, 3: Muchas veces, 99: No respondió
  anios?: number;      // 1: 1 año o menos, 2: 2 años, ... 98: No recuerda
  parentesco?: string; // Hijo/a, Cónyuge/Pareja, Yerno/Nuera, Nieto/a, Hermano/a, Cuidador/a, Vecino/a, Desconocido/a, Otro
  sexoAgresor?: string;// Hombre, Mujer
}

export interface ResultadoDetalle {
  totalPositivos: number;
  maltratoDetectado: boolean;
  maltratoFisico: boolean;
  maltratoPsicologico: boolean;
  maltratoNegligencia: boolean;
  maltratoEconomico: boolean;
  maltratoSexual: boolean;
  categoria: string;
  dominiosAfectados: string[];
  recomendaciones: string[];
}

export interface PreviewResponse {
  idPaciente: string;
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
}

export interface OperationResponse {
  operationId: string;
  status: string;
  message: string;
  analisis: PreviewResponse;
}

export interface TrackResponse {
  operationId?: string;
  idOperacion?: string;
  estado: 'received' | 'processing' | 'done' | 'failed';
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  error?: string;
}

export interface HistorialItem {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente?: string;
  idGeriatra: string;
  fechaCreacion?: string;
  fecha?: string;
  totalPositivos: number;
  puntuacionTotal?: number;
  maltratoDetectado: boolean;
  categoria: string;
  nivelRiesgo?: string;
  interpretacion: string;
  dominiosAfectados: string[];
}

export interface TestDetalleResponse {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  tipoTest: string;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal?: number;
  nivelRiesgo?: string;
  resultado: ResultadoDetalle;
  interpretacion: string;
  descripcion: string;
  observaciones?: string;
  respuestas: Record<string, number>;
  detallesAfectaciones?: Record<string, AfectacionDetalle>;
  notas?: Record<string, string>;
  createdAt: string;
}

export interface PreguntaMaltrato {
  id: string; // P1..P22
  numero: number;
  dominio: 'FISICO' | 'PSICOLOGICO' | 'NEGLIGENCIA' | 'ECONOMICO' | 'SEXUAL';
  dominioEtiqueta: string;
  enunciado: string;
}

export interface SeccionMaltrato {
  id: 'FISICO' | 'PSICOLOGICO' | 'NEGLIGENCIA' | 'ECONOMICO' | 'SEXUAL';
  titulo: string;
  descripcion: string;
  preguntas: PreguntaMaltrato[];
}

export interface TestPayload {
  idPaciente: string;
  fecha: string;
  respuestas: Record<string, number>;
  detallesAfectaciones?: Record<string, AfectacionDetalle>;
  notas?: Record<string, string>;
  observaciones?: string;
}

export interface PacienteInfo {
  idPaciente: string;
  idPacienteLocal?: number;
  totalEvaluaciones: number;
  ultimaEvaluacion?: HistorialItem | null;
  historialReciente?: HistorialItem[];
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

