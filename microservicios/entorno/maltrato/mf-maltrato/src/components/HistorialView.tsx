import React, { useEffect, useState } from 'react';
import {
  Calendar,
  User,
  History,
  PlusCircle,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  X,
  Printer,
  Eye,
  Loader2,
  FileText,
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse } from '../types/maltrato.types';
import { MaltratoApiService } from '../services/maltratoService';
import { TODAS_LAS_PREGUNTAS } from '../data/catalogoPreguntas';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_MALTRATO: FranjaClinica[] = [
  {
    min: 1,
    max: 22,
    etiqueta: 'Probable maltrato',
    rangoTexto: '1-22 reactivos',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
  {
    min: 0,
    max: 0.99,
    etiqueta: 'Sin detección',
    rangoTexto: '0 reactivos',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
];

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
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'Evaluador',
  token = '',
  nombrePaciente,
  edadPaciente,
  nombreInstrumento = 'Historial de Evaluaciones de Maltrato Geriátrico',
  dominioTexto = 'Registro Longitudinal · Entorno Social',
  descripcionTest = 'evaluaciones de detección de maltrato',
  origen = 'shell',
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
      const data = await MaltratoApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
    } catch (err: any) {
      console.error('Error al cargar historial:', err);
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
      const detalle = await MaltratoApiService.obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
      setDetallesMap((prev) => ({ ...prev, [idTest]: detalle }));
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const ultimoRegistro = historial[0];
  const ultimoDiagnosticoEsPositivo = ultimoRegistro ? ultimoRegistro.maltratoDetectado : false;

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      {/* 1. Pleca Superior Institucional (Altura y diseño 100% idénticos a la Top Bar de evaluación) */}
      <header
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all no-print"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Botón único de retorno adaptativo: "Menú" desde Shell, "Volver a evaluación" desde Test o Modal */}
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
              <span>{origen === 'test' || origen === 'modal' ? 'Regresar a evaluación' : 'Menú Principal'}</span>
            </button>

            <svg
              viewBox="0 0 256 256"
              className="hidden sm:block w-8 h-8 text-[#FAF7F2] shrink-0"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
              <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
              <circle cx="128" cy="116" r="24" />
              <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
            </svg>
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white truncate">
                SISTEMA DE EVALUACIÓN GERIÁTRICA
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide hidden sm:block truncate">
                GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
              </span>
            </div>
          </div>

          {/* Información del Paciente y Evaluador en Top Bar */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D] shrink-0" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente || '—'}</span>
              {nombrePaciente && (
                <span className="text-[#E5D5C0] font-semibold border-l border-[#7B5235] pl-1.5 ml-0.5 hidden md:inline truncate max-w-[200px] lg:max-w-[280px]">
                  {nombrePaciente} {edadPaciente ? `(${edadPaciente} a)` : ''}
                </span>
              )}
            </div>
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra || 'Evaluador'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Sub-cabecera con Acciones (Sin botones duplicados de volver; sólo Actualizar y Nueva Evaluación) */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6 no-print">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              {dominioTexto}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              {nombreInstrumento}
            </h1>
            <p className="text-xs text-[#5C4331] mt-1">
              Registro histórico de {descripcionTest} aplicadas al paciente{' '}
              <span className="font-bold text-[#2B1D14]">{idPaciente || '—'}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={cargarHistorial}
              disabled={cargando}
              className="tap-target px-3 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
              title="Actualizar historial"
            >
              <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Contenido Principal */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 w-full flex-1">
        {/* Métricas Resumen (3 Tarjetas fijas obligatorias) */}
        {!cargando && !error && historial.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                Total Evaluaciones
              </span>
              <p className="text-3xl font-extrabold text-[#2B1D14] mt-1 tabular-nums">
                {historial.length}
              </p>
              <span className="text-xs text-[#5C4331] mt-0.5 block">
                Registros en el expediente
              </span>
            </div>

            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                Última Valoración
              </span>
              <div className="flex items-center gap-2 mt-1.5">
                <Calendar className="w-4 h-4 text-[#7B4D29] shrink-0" aria-hidden="true" />
                <p className="text-base sm:text-lg font-bold text-[#2B1D14]">
                  {ultimoRegistro?.fechaCreacion || ultimoRegistro?.fecha || 'Sin registros'}
                </p>
              </div>
              <span className="text-xs text-[#5C4331] mt-0.5 block">
                Fecha de aplicación más reciente
              </span>
            </div>

            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                Diagnóstico Reciente
              </span>
              <div className="flex items-center gap-2 mt-1.5">
                {ultimoDiagnosticoEsPositivo ? (
                  <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                )}
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-extrabold border ${ultimoDiagnosticoEsPositivo
                      ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                      : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                    }`}
                >
                  {ultimoDiagnosticoEsPositivo ? 'Posible Maltrato' : 'Sin Sospecha'}
                </span>
              </div>
              <span className="text-xs text-[#5C4331] mt-0.5 block">
                {ultimoRegistro ? `${ultimoRegistro.totalPositivos} de 22 reactivos afirmativos` : 'Sin datos'}
              </span>
            </div>
            </div>

            <EvolucionChart
              puntos={historial.map((h) => ({
                idTest: h.idTest,
                numeroEvaluacion: h.numeroEvaluacion,
                folio: h.folio,
                fechaCreacion: h.fechaCreacion || h.fecha || '',
                puntuacionTotal: h.totalPositivos ?? h.puntuacionTotal ?? 0,
                categoriaKey: h.categoria,
                categoriaTexto: h.maltratoDetectado ? 'Probable Maltrato' : 'Sin Maltrato',
              }))}
              titulo="Evolución de Tamizaje de Maltrato (GMS)"
              minPuntos={0}
              maxPuntos={22}
              unidadPuntos="reactivos"
              mayorPuntajeEsMejor={false}
              franjas={FRANJAS_MALTRATO}
              umbralesCorte={[1]}
              cargandoDetalle={cargandoDetalle}
              onSelectTest={abrirDetalle}
            />
          </>
        )}

        {/* Estados: Cargando / Error / Vacío / Lista */}
        {cargando ? (
          <div className="flex flex-col items-center justify-center py-16 text-[#5C4331]">
            <Loader2 className="w-8 h-8 animate-spin text-[#B38E5D] mb-3" />
            <p className="text-sm font-semibold">Cargando evaluaciones previas...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-center">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-[#DC2626]" />
            <p className="font-bold text-sm mb-2">{error}</p>
            <button
              type="button"
              onClick={cargarHistorial}
              className="px-4 py-2 bg-[#DC2626] text-white rounded-xl text-xs font-bold hover:bg-[#B91C1C] cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : historial.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#FAF7F2] border border-[#DDD0BF] text-center text-[#5C4331]">
            <FileText className="w-12 h-12 mx-auto mb-3 text-[#B38E5D]/60" />
            <h3 className="text-base font-bold text-[#2B1D14] mb-1">Sin evaluaciones registradas</h3>
            <p className="text-xs sm:text-sm max-w-md mx-auto mb-4">
              Este paciente no cuenta con evaluaciones previas de la Escala Geriátrica de Maltrato en el sistema.
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="px-4 py-2.5 bg-[#5A3A25] text-white rounded-xl text-xs font-bold hover:bg-[#6E482F] cursor-pointer"
            >
              Iniciar Primera Evaluación
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {historial.map((item, index) => {
              const esPositivo = item.maltratoDetectado;
              const numeroEval = item.numeroEvaluacion ?? (historial.length - index);
              const folioTexto = item.folio || `MALT-${String(item.idTest).padStart(4, '0')}`;
              const fechaTexto = item.fechaCreacion || item.fecha || 'Sin fecha';

              return (
                <div
                  key={item.idTest}
                  className="bg-[#FAF7F2] rounded-xl border-2 border-[#DDD0BF] p-4 sm:p-5 hover:border-[#8D5B36] transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${esPositivo
                          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                          : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                        }`}
                    >
                      {esPositivo ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-[#3C2415] text-[#FAF7F2]">
                          TEST #{numeroEval}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#7B4D29] bg-[#EFE8DC] border border-[#DDD0BF] px-2 py-0.5 rounded">
                          Folio: {folioTexto}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#5C4331]">
                          <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                          {fechaTexto}
                        </span>
                        <span className="text-xs text-[#5C4331]">
                          · Evaluador: <strong>{item.idGeriatra}</strong>
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-[#2B1D14]">
                        {item.interpretacion}
                      </h3>

                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs font-bold text-[#2B1D14]">
                          Positivos: {item.totalPositivos} / 22 reactivos
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${esPositivo
                              ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                              : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                            }`}
                        >
                          {esPositivo ? 'Posible Maltrato' : 'Sin Sospecha'}
                        </span>
                        {item.dominiosAfectados &&
                          item.dominiosAfectados.map((d) => (
                            <span
                              key={d}
                              className="text-[10px] font-bold px-2 py-0.5 rounded border bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]"
                            >
                              {d}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                    <button
                      type="button"
                      onClick={() => abrirDetalle(item.idTest)}
                      disabled={cargandoDetalle}
                      className="tap-target px-4 py-2 bg-white hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] hover:border-[#8D5B36] text-[#3C2415] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                    >
                      <Eye className="w-4 h-4 text-[#7B4D29]" />
                      <span>Ver Detalle Completo</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 4. Modal de Detalle Completo del Test Histórico (ESTRUCTURA IDÉNTICA A ResumenModal) */}
      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-historial-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
            {/* Cabecera del Modal */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
              <div className="flex items-center gap-3 min-w-0 pr-1">
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${testSeleccionado.resultado.maltratoDetectado
                      ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                      : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                    }`}
                >
                  {testSeleccionado.resultado.maltratoDetectado ? (
                    <AlertCircle className="w-5 h-5 text-[#DC2626]" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 id="modal-historial-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                    Detalle Clínico de Evaluación
                  </h3>
                  <p className="text-xs text-[#6A5648] leading-normal break-words">
                    Valoración Geriátrica Integral · Escala Geriátrica de Maltrato (INGER · Anexo 22)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                aria-label="Cerrar ventana modal"
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido Desplazable del Detalle Clínico */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {/* Tarjeta de Puntuación */}
              <div
                className={`p-4 sm:p-5 rounded-xl border-2 shadow-sm ${testSeleccionado.resultado.maltratoDetectado
                    ? 'bg-[#FEF2F2]/70 border-[#FECACA]'
                    : 'bg-[#F0FDF4]/70 border-[#BBF7D0]'
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                      Total de Reactivos Afirmativos
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                        {testSeleccionado.resultado.totalPositivos}
                      </span>
                      <span className="text-sm font-semibold text-[#5C4331]">
                        / 22 reactivos
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border shadow-2xs ${testSeleccionado.resultado.maltratoDetectado
                          ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                          : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                        }`}
                    >
                      {testSeleccionado.resultado.maltratoDetectado
                        ? 'Posible Maltrato'
                        : 'Sin Sospecha de Maltrato'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Desglose de Reactivos Valorados */}
              <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
                <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-2.5">
                  Respuestas a los 22 Reactivos
                </span>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {TODAS_LAS_PREGUNTAS.map((p) => {
                    const valor = testSeleccionado.respuestas[p.id] ?? 0;
                    const detalle = testSeleccionado.detallesAfectaciones?.[p.id];
                    const esSi = valor === 1;

                    return (
                      <div
                        key={p.id}
                        className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF] text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#2B1D14]">
                            {p.numero}. {p.enunciado}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border shrink-0 ${esSi
                                ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                                : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                              }`}
                          >
                            {esSi ? '1 pt (Sí)' : '0 pts (No)'}
                          </span>
                        </div>

                        {esSi && detalle && (
                          <div className="mt-2 pt-2 border-t border-[#DDD0BF] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#5C4331]">
                            <div>
                              <span className="font-bold block text-[#2B1D14]">Frecuencia:</span>
                              <span>
                                {detalle.frecuencia === 1
                                  ? 'Una vez'
                                  : detalle.frecuencia === 2
                                    ? 'Pocas veces'
                                    : detalle.frecuencia === 3
                                      ? 'Muchas veces'
                                      : 'No respondió'}
                              </span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">Años:</span>
                              <span>
                                {detalle.anios === 98 ? 'No recuerda' : `${detalle.anios} año(s)`}
                              </span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">Parentesco:</span>
                              <span>{detalle.parentesco || 'No especificado'}</span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">Sexo agresor:</span>
                              <span>{detalle.sexoAgresor || 'No especificado'}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Observaciones registradas */}
              {testSeleccionado.observaciones && (
                <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331]">
                  <span className="font-bold text-[#2B1D14] block mb-1">
                    Observaciones registradas en consulta:
                  </span>
                  <p className="italic">{testSeleccionado.observaciones}</p>
                </div>
              )}

              {/* Metadatos Clínicos (4 Columnas normalizadas) */}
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
                  <span className="font-bold text-[#2B1D14]">
                    Test #{testSeleccionado.numeroEvaluacion ?? testSeleccionado.idTest}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Folio Clínico</span>
                  <span className="font-mono font-bold text-[#2B1D14]">
                    {testSeleccionado.folio || `MALT-${String(testSeleccionado.idTest).padStart(4, '0')}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Pie del Modal */}
            <div className="p-4 sm:p-5 border-t border-[#DDD3C4] bg-[#FAF7F2] flex items-center justify-between flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3.5 py-2 rounded-lg border-2 border-[#DDD0BF] bg-white hover:bg-[#F3ECE1] text-[#2B1D14] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir Resumen</span>
              </button>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
              >
                <span>Cerrar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
