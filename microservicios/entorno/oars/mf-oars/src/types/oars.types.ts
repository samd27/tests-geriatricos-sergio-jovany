export type NivelRecursosOars =
  | 'EXCELENTES_RECURSOS'
  | 'BUENOS_RECURSOS'
  | 'LIGERAMENTE_DETERIORADOS'
  | 'MODERADAMENTE_DETERIORADOS'
  | 'BASTANTE_DETERIORADOS'
  | 'TOTALMENTE_DETERIORADOS';

export interface RespuestaItem {
  seccion: string;
  valor: number;
  nota?: string | null;
}

export interface ResultadoDetalle {
  puntuacionTotal: number;
  nivelRecursos: NivelRecursosOars;
  puntajesPorItem: Record<string, number>;
  clasificacionPorItem: Record<string, string>;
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
  nivelRecursos: NivelRecursosOars;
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
  nivelRecursos: NivelRecursosOars;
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
  icono?: string;
}

export interface PreguntaOarsConfig {
  id: string;
  numero: number;
  codigo: string;
  titulo: string;
  instruccion?: string;
  tipo: 'single' | 'multi' | 'number' | 'boolean';
  opciones: OpcionRespuesta[];
  requiereEspecificar?: boolean;
  placeholderEspecificar?: string;
  condicionVisible?: (respuestas: Record<string, number>) => boolean;
}

