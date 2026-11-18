export type NivelRecursosDiazVeiga =
  | 'SIN_REDES_ACTIVAS'
  | 'UNA_RED_ACTIVA'
  | 'DOS_REDES_ACTIVAS'
  | 'TRES_REDES_ACTIVAS'
  | 'CUATRO_REDES_ACTIVAS';

export interface RespuestaItem {
  seccion: string;
  valor: number;
  nota?: string | null;
}

export interface ResultadoDetalle {
  puntuacionTotal: number;
  nivelRecursos: NivelRecursosDiazVeiga;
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
  nivelRecursos: NivelRecursosDiazVeiga;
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
  nivelRecursos: NivelRecursosDiazVeiga;
  edad?: number;
  interpretacion: string;
  descripcion: string;
  observaciones?: string;
  resultado: ResultadoDetalle;
  respuestas: RespuestaItem[];
}

export interface PacienteDemografico {
  idPaciente: string;
  nombreCompleto: string;
  edad: number;
  sexo: string;
  fechaNacimiento?: string;
}

export interface OpcionRespuesta {
  valor: number;
  etiqueta: string;
  descripcion?: string;
}

export interface PreguntaDiazVeigaConfig {
  id: string;
  numero: number;
  codigo: string;
  bloque: 'Identificación' | 'Cónyuge' | 'Hijos' | 'Familiares próximos' | 'Amigos';
  titulo: string;
  instruccion?: string;
  opciones: OpcionRespuesta[];
  requiereEspecificar?: boolean;
  placeholderEspecificar?: string;
  condicionVisible?: (respuestas: Record<string, number>) => boolean;
}

