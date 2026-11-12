import React, { useEffect, useState } from 'react';
import {
  Calendar,
  User,
  History,
  PlusCircle,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  ChevronRight,
  X,
  Printer,
  LucideIcon,
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse } from '../types/oars.types';

export interface EstiloBadgeHistorial {
  clase: string;
  icono: LucideIcon;
  texto: string;
}

export interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token?: string;
  nombrePaciente?: string;
  edadPaciente?: number;
  nombreInstrumento?: string;
  dominioTexto?: string;
  descripcionTest?: string;
  origen?: 'shell' | 'test' | 'modal';
  nombresPreguntas?: Record<string, string>;
  obtenerHistorial: (idPaciente: string, token?: string, page?: number, size?: number) => Promise<HistorialItem[]>;
  obtenerDetalle: (idTest: number, token?: string) => Promise<TestDetalleResponse>;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

const getBadgeOars = (grado: number, nivel: string): EstiloBadgeHistorial => {
  switch (grado) {
    case 1:
      return {
        clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        icono: CheckCircle2,
        texto: 'Excelentes Recursos',
      };
    case 2:
      return {
        clase: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
        icono: CheckCircle2,
        texto: 'Buenos Recursos',
      };
    case 3:
      return {
        clase: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        icono: AlertTriangle,
        texto: 'Ligeramente Deteriorados',
      };
    case 4:
      return {
        clase: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
        icono: AlertTriangle,
        texto: 'Moderadamente Deteriorados',
      };
    case 5:
      return {
        clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        icono: AlertCircle,
        texto: 'Bastante Deteriorados',
      };
    case 6:
    default:
      return {
        clase: 'bg-[#FFF1F2] text-[#881337] border-[#FECDD3]',
        icono: ShieldAlert,
        texto: 'Totalmente Deteriorados',
      };
  }
};

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token,
  nombrePaciente,
  edadPaciente,
  nombreInstrumento = 'Historial de Escala de Recursos Sociales OARS',
  dominioTexto = 'Registro Longitudinal · Área de Entorno (INGER · Anexo 23)',
  descripcionTest = 'evaluaciones de recursos sociales OARS',
  origen = 'shell',
  nombresPreguntas = {},
  obtenerHistorial,
  obtenerDetalle,
  onNuevaEvaluacion,
  onVolver,
}) => {
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [testSeleccionado, setTestSeleccionado] = useState<TestDetalleResponse | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [detallesMap, setDetallesMap] = useState<Record<number, TestDetalleResponse>>({});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && testSeleccionado) {
        setTestSeleccionado(null);
      }
    };
    if (testSeleccionado) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [testSeleccionado]);

  const cargarHistorial = async () => {
    try {
      setCargando(true);
      setError(null);
      const data = await obtenerHistorial(idPaciente, token, 1, 30);
      setHistorial(data || []);
    } catch (err: any) {
      console.error('Error al cargar historial OARS:', err);
      setError(err.message || 'No se pudo cargar el historial del paciente');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarHistorial();
  }, [idPaciente, token]);

  const abrirDetalle = async (idTest: number) => {
    if (detallesMap[idTest]) {
      setTestSeleccionado(detallesMap[idTest]);
      return;
    }

    try {
      setCargandoDetalle(true);
      const detalle = await obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
      setDetallesMap((prev) => ({ ...prev, [idTest]: detalle }));
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      {/* 1. Pleca Superior Institucional (Altura y diseño 100% idénticos a la Top Bar de evaluación) */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Botón único de retorno adaptativo */}
            <button
              type="button"
              onClick={() => {
                if ((origen === 'test' || origen === 'modal') && onVolver) {
                  onVolver();
                } else {
                  window.location.href = '/sesion';
                }
              }}
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
              title={
                origen === 'test' || origen === 'modal'
                  ? 'Regresar a la evaluación en curso'
                  : 'Regresar a la selección de instrumentos (Menú principal)'
              }
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span>{origen === 'test' || origen === 'modal' ? 'Volver a evaluación' : 'Menú'}</span>
            </button>

            <div className="hidden sm:flex w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] items-center justify-center shrink-0 shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 text-[#FAF7F2]"
              >
                <path d="M12 4v16M4 12h16" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white truncate">
                SISTEMA DE EVALUACIÓN GERIÁTRICA
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide hidden sm:block truncate">
                GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
              </span>
            </div>
          </div>

          {/* Información del Paciente y Evaluador */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D] shrink-0" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>
              {nombrePaciente && (
                <span className="text-[#E5D5C0] font-semibold border-l border-[#7B5235] pl-1.5 ml-0.5 hidden md:inline truncate max-w-[200px] lg:max-w-[280px]">
                  {nombrePaciente} {edadPaciente ? `(${edadPaciente} a)` : ''}
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sub-cabecera Arena del Historial */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              {dominioTexto}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              {nombreInstrumento}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C4331] mt-0.5">
              Registro histórico de {descripcionTest} para el expediente del paciente.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={cargarHistorial}
              disabled={cargando}
              className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
              title="Recargar historial"
            >
              <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-3.5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
              title="Iniciar una nueva evaluación clínica"
            >
              <PlusCircle className="w-4 h-4 text-[#C8AD8D]" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Cuerpo del Historial */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 pb-16">
        {/* Resumen Métrico Superior */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block">
              Total Evaluaciones
            </span>
            <span className="text-3xl font-extrabold text-[#2B1D14] mt-1 block">
              {historial.length}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block">
              Última Valoración
            </span>
            <span className="text-base font-extrabold text-[#2B1D14] mt-2 block">
              {historial.length > 0 ? historial[0].fechaCreacion : 'Sin registros'}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block">
              Diagnóstico Reciente
            </span>
            <div className="mt-2 flex items-center gap-2">
              {historial.length > 0 ? (
                <>
                  <span className="text-lg font-extrabold text-[#2B1D14]">
                    Grado {historial[0].puntuacionTotal}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-extrabold border ${getBadgeOars(historial[0].puntuacionTotal, historial[0].nivelRecursos).clase}`}>
                    {getBadgeOars(historial[0].puntuacionTotal, historial[0].nivelRecursos).texto}
                  </span>
                </>
              ) : (
                <span className="text-xs text-[#8C7A6B]">N/A</span>
              )}
            </div>
          </div>
        </div>

        {/* Listado de Evaluaciones */}
        {cargando ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-[#DDD0BF] p-8">
            <RotateCw className="w-8 h-8 text-[#7B4D29] animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-[#5C4331]">Cargando historial de evaluaciones...</p>
          </div>
        ) : error ? (
          <div className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-xl p-6 text-center text-[#991B1B]">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-[#DC2626]" />
            <p className="text-sm font-bold mb-3">{error}</p>
            <button
              type="button"
              onClick={cargarHistorial}
              className="px-4 py-2 bg-[#991B1B] text-white rounded-lg text-xs font-bold hover:bg-[#7F1D1D] transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : historial.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-[#DDD0BF] p-8">
            <History className="w-10 h-10 text-[#C4B5A0] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#2B1D14] mb-1">
              No hay evaluaciones registradas
            </h3>
            <p className="text-xs text-[#6A5648] max-w-md mx-auto mb-4">
              Este paciente aún no cuenta con evaluaciones registradas de la Escala de Recursos Sociales OARS.
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              Realizar Primera Evaluación
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {historial.map((item) => {
              const badge = getBadgeOars(item.puntuacionTotal, item.nivelRecursos);
              const IconoRiesgo = badge.icono;

              return (
                <div
                  key={item.idTest}
                  onClick={() => abrirDetalle(item.idTest)}
                  className="bg-white rounded-xl p-4 sm:p-5 border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#DDD0BF] flex items-center justify-center font-mono font-extrabold text-[#7B4D29] text-xs shrink-0 group-hover:border-[#8D5B36] transition-colors">
                      #{item.numeroEvaluacion}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="font-mono text-xs font-bold text-[#5C4331]">
                          {item.folio || `OARS-${String(item.idTest).padStart(4, '0')}`}
                        </span>
                        <span className="text-[#8C7A6B]">·</span>
                        <span className="text-xs text-[#5C4331] flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                          {item.fechaCreacion}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#2B1D14] truncate">
                        {item.interpretacion}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex flex-col items-end">
                      <span className="text-sm font-extrabold text-[#2B1D14]">
                        Grado {item.puntuacionTotal}
                      </span>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border flex items-center gap-1.5 ${badge.clase}`}>
                      <IconoRiesgo className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">{badge.texto}</span>
                    </span>

                    <ChevronRight className="w-4 h-4 text-[#8C7A6B] group-hover:text-[#2B1D14] transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 4. Modal de Detalle Completo de Evaluación Histórica (Idéntico a ResumenModal) */}
      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
            {/* Cabecera */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2]">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${getBadgeOars(testSeleccionado.puntuacionTotal, testSeleccionado.nivelRecursos).clase}`}>
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    Evaluación Histórica #{testSeleccionado.numeroEvaluacion}
                  </h3>
                  <p className="text-xs text-[#6A5648]">
                    Folio: {testSeleccionado.folio} · Fecha: {testSeleccionado.fechaCreacion}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido con scroll */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {/* Tarjeta de Puntaje */}
              <div className={`p-4 rounded-xl border-2 ${getBadgeOars(testSeleccionado.puntuacionTotal, testSeleccionado.nivelRecursos).clase}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                      Resultado OARS
                    </span>
                    <div className="text-3xl font-extrabold text-[#2B1D14] mt-0.5">
                      Grado {testSeleccionado.puntuacionTotal} / 6
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg text-xs font-extrabold border bg-white/70">
                    {getBadgeOars(testSeleccionado.puntuacionTotal, testSeleccionado.nivelRecursos).texto}
                  </span>
                </div>
                <p className="text-xs mt-2 text-[#3C2415]">
                  {testSeleccionado.descripcion}
                </p>
              </div>

              {/* Desglose de respuestas */}
              {testSeleccionado.respuestas && testSeleccionado.respuestas.length > 0 && (
                <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-2">
                    Respuestas Registradas
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {testSeleccionado.respuestas.map((r) => (
                      <div key={r.seccion} className="p-2 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                        <span className="font-bold text-[#2B1D14] block">
                          {nombresPreguntas[r.seccion] || r.seccion}
                        </span>
                        <span className="text-[#5C4331] text-[11px]">
                          Valor: {r.valor} {r.nota ? `· Nota: ${r.nota}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Observaciones si existen */}
              {testSeleccionado.observaciones && (
                <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331]">
                  <span className="font-bold text-[#2B1D14] block mb-1">Observaciones clínicas:</span>
                  <p className="italic">{testSeleccionado.observaciones}</p>
                </div>
              )}

              {/* Metadatos clínicos de 4 columnas */}
              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Paciente</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idPaciente}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluador</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idGeriatra}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluación</span>
                  <span className="font-bold text-[#2B1D14]">Test #{testSeleccionado.numeroEvaluacion}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Folio</span>
                  <span className="font-mono font-bold text-[#2B1D14]">{testSeleccionado.folio}</span>
                </div>
              </div>
            </div>

            {/* Pie */}
            <div className="p-4 border-t border-[#DDD3C4] bg-[#FAF7F2] flex justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3 py-1.5 rounded-lg border-2 border-[#DDD0BF] bg-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-4 py-1.5 bg-[#3C2415] text-white rounded-lg text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

