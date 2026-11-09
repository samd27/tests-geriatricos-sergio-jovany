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
  ChevronRight,
  X,
  Printer,
  Heart
} from 'lucide-react';
import { Gds15ApiService } from '../services/gds15Service';
import { HistorialItem, TestDetalleResponse } from '../types/gds15.types';
import { PREGUNTAS_GDS15 } from '../data/catalogoPreguntas';

interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token?: string;
  nombrePaciente?: string;
  edadPaciente?: number;
  origen?: 'shell' | 'test' | 'modal';
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token = '',
  nombrePaciente,
  edadPaciente,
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
      const data = await Gds15ApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
    } catch (err: any) {
      console.error('Error al cargar historial GDS-15:', err);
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
      const detalle = await Gds15ApiService.obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
      setDetallesMap((prev) => ({ ...prev, [idTest]: detalle }));
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const getBadgeCategoria = (categoria: string) => {
    if (categoria === 'NORMAL') {
      return {
        clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        texto: 'Normal',
        icono: CheckCircle2,
      };
    }
    return {
      clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
      texto: 'Síntomas Depresivos',
      icono: AlertTriangle,
    };
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col justify-between font-sans antialiased">
      <div>
        {/* 1. Pleca Superior de Identidad Institucional (Top Bar fija con botón Menú, sin logo, con paciente y evaluador) */}
        <header className="mb-6 shadow-sm">
          <div
            className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
            style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
          >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
              {/* Lado izquierdo: Botón Menú Principal / Regresar + Identidad del Sistema */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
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
                  title={origen === 'test' || origen === 'modal' ? 'Regresar a la evaluación en curso' : 'Regresar a la selección de instrumentos (Menú principal)'}
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                  <span>{origen === 'test' || origen === 'modal' ? 'Regresar a evaluación' : 'Menú Principal'}</span>
                </button>

                <div className="flex flex-col min-w-0">
                  <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white truncate">
                    SISTEMA DE EVALUACIÓN GERIÁTRICA
                  </span>
                  <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide hidden sm:block truncate">
                    GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
                  </span>
                </div>
              </div>

              {/* Lado derecho: Paciente y Evaluador */}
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
                  <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Sub-cabecera Arena / Título y Acciones */}
          <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                  Expediente Clínico · Valoración Afectiva
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                  Historial Clínico: Escala Geriátrica de Depresión (GDS-15)
                </h1>
              </div>

              {/* Botones de Cabecera */}
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={cargarHistorial}
                  disabled={cargando}
                  className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                  title="Recargar el historial de evaluaciones desde el servidor"
                >
                  <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Actualizar</span>
                </button>

                <button
                  type="button"
                  onClick={onNuevaEvaluacion}
                  className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                  title="Iniciar un nuevo formulario de evaluación para este paciente"
                >
                  <PlusCircle className="w-4 h-4 text-[#E5D5C0]" />
                  <span>Nueva Evaluación</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Contenido Principal */}
        <main className="max-w-5xl mx-auto px-4 sm:px-6">
          {/* Métricas Resumen */}
          {!cargando && !error && historial.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Total Evaluaciones
                </span>
                <p className="text-3xl font-extrabold text-[#2B1D14] mt-1 tabular-nums">
                  {historial.length}
                </p>
                <span className="text-xs text-[#6A5648] mt-0.5 block">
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
                    {historial[0]?.fechaCreacion || 'Sin registros'}
                  </p>
                </div>
                <span className="text-xs text-[#6A5648] mt-0.5 block">
                  Evaluación más reciente
                </span>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Diagnóstico Reciente
                </span>
                <div className="mt-1">
                  {(() => {
                    const badge = getBadgeCategoria(historial[0]?.categoriaDepresion || '');
                    const IconoBadge = badge.icono;
                    return (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                        <IconoBadge className="w-3.5 h-3.5 shrink-0" />
                        <span>{badge.texto}</span>
                        <span className="font-black">({historial[0]?.puntuacionTotal} pts)</span>
                      </span>
                    );
                  })()}
                </div>
                <span className="text-xs text-[#6A5648] mt-1 block">
                  Estado afectivo actual
                </span>
              </div>
            </div>
          )}

          {/* Estado de Carga */}
          {cargando && (
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-12 text-center shadow-sm">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#3C2415] border-t-transparent mb-3" />
              <p className="text-sm font-bold text-[#3C2415]">Consultando expediente clínico afectivo...</p>
              <p className="text-xs text-[#6A5648] mt-1">Recuperando registros del paciente {idPaciente}</p>
            </div>
          )}

          {/* Estado de Error */}
          {!cargando && error && (
            <div className="bg-[#FEF2F2] border-2 border-[#FCA5A5] rounded-xl p-6 text-center shadow-sm">
              <AlertTriangle className="w-8 h-8 text-[#991B1B] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#991B1B] mb-1">No se pudo cargar el historial</p>
              <p className="text-xs text-[#7F1D1D] max-w-md mx-auto mb-4">{error}</p>
              <button
                type="button"
                onClick={cargarHistorial}
                className="tap-target px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-lg text-xs font-bold shadow-sm transition active:scale-[0.98]"
              >
                Reintentar Consulta
              </button>
            </div>
          )}

          {/* Estado Vacío: Sin Evaluaciones */}
          {!cargando && !error && historial.length === 0 && (
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-12 text-center shadow-sm">
              <div className="w-16 h-16 bg-[#EDE6DC] text-[#3C2415] border-2 border-[#C9BBA7] rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-[#7B4D29]" />
              </div>
              <h2 className="text-lg font-extrabold text-[#2B1D14] mb-1">
                No hay evaluaciones registradas
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4331] max-w-md mx-auto mb-6">
                El paciente <strong className="text-[#2B1D14]">{idPaciente}</strong> no tiene historial previo en la Escala Geriátrica de Depresión (GDS-15).
              </p>
              <button
                type="button"
                onClick={onNuevaEvaluacion}
                className="tap-target inline-flex items-center gap-2 px-6 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#E5D5C0]" />
                <span>Iniciar Primera Evaluación</span>
              </button>
            </div>
          )}

          {/* Listado de Evaluaciones Guardadas */}
          {!cargando && !error && historial.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#7B4D29]">
                  Registros Históricos ({historial.length})
                </h2>
                <span className="text-xs text-[#6A5648] font-medium">
                  Ordenado del más reciente al más antiguo
                </span>
              </div>

              {historial.map((item) => {
                const badge = getBadgeCategoria(item.categoriaDepresion);
                const IconoBadge = badge.icono;

                return (
                  <div
                    key={item.idTest}
                    onClick={() => abrirDetalle(item.idTest)}
                    className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 sm:p-5 shadow-sm hover:border-[#8D5B36] hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 flex flex-col items-center justify-center bg-white rounded-xl border border-[#DDD0BF] text-[#7B4D29] shrink-0 group-hover:border-[#8D5B36] group-hover:bg-[#F3ECE1] transition-colors shadow-2xs">
                        <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#8C7A6B] leading-none">TEST</span>
                        <span className="text-base sm:text-lg font-black text-[#2B1D14] leading-tight tabular-nums mt-0.5">
                          {item.numeroEvaluacion ?? item.idTest}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.folio && (
                            <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2 py-0.5 rounded border border-[#C9BBA7]">
                              Folio: {item.folio}
                            </span>
                          )}
                          <span className="text-xs text-[#5C4331] flex items-center gap-1 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                            {item.fechaCreacion}
                          </span>
                        </div>
                        <p className="text-sm sm:text-base font-extrabold text-[#2B1D14] mt-1">
                          Puntaje obtenido: {item.puntuacionTotal} / 15 puntos
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#DDD0BF]">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                        <IconoBadge className="w-3.5 h-3.5 shrink-0" />
                        <span>{badge.texto}</span>
                      </span>

                      <div className="p-1.5 rounded-lg bg-white border border-[#D5C9B8] text-[#7B4D29] group-hover:bg-[#3C2415] group-hover:text-white transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* 3. Pie de Plataforma Institucional */}
      <footer
        className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6"
        style={{ paddingBottom: 'max(1rem, calc(1rem + env(safe-area-inset-bottom, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
          <div>
            <strong className="text-[#2B1D14]">Plataforma de Valoración Geriátrica Integral</strong>
            <p className="text-[11px] text-[#6A5648] mt-0.5">
              Alineada a los criterios y metodologías de la Guía de Instrumentos de Evaluación Geriátrica Integral (INGER).
            </p>
          </div>
          <div>
            <span>
              Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong>
            </span>
          </div>
        </div>
      </footer>

      {/* Modal de Detalle Completo del Test Histórico */}
      {testSeleccionado && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-historial-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setTestSeleccionado(null);
            }
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#2B1D14]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
        >
          <div className="bg-[#FAF7F2] rounded-2xl shadow-2xl border-2 border-[#DDD0BF] max-w-3xl w-full max-h-[90dvh] flex flex-col overflow-hidden">
            {/* Cabecera del Modal */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl border bg-white border-[#DDD0BF] text-[#7B4D29] shadow-xs">
                  <Heart className="w-5 h-5 text-[#691C32]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 id="modal-historial-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14]">
                      Detalle de Evaluación · Test #{testSeleccionado.numeroEvaluacion ?? testSeleccionado.idTest}
                    </h3>
                    {testSeleccionado.folio && (
                      <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2 py-0.5 rounded border border-[#C9BBA7]">
                        Folio: {testSeleccionado.folio}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6A5648] mt-0.5">
                    Fecha: {testSeleccionado.fechaCreacion} · Paciente: {testSeleccionado.idPaciente} · Evaluador: {testSeleccionado.idGeriatra}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-xl transition-colors cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {/* Resumen Clínico */}
              <div className="p-4 rounded-xl border bg-white border-[#DDD0BF]">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[#7B4D29]">
                    Diagnóstico Clínico
                  </span>
                  <span className="text-2xl font-black text-[#2B1D14]">
                    {testSeleccionado.puntuacionTotal} <span className="text-sm font-bold text-[#5C4331]">/ 15 pts</span>
                  </span>
                </div>
                <p className="text-sm font-bold text-[#2B1D14] mb-1">{testSeleccionado.interpretacion}</p>
                <p className="text-xs text-[#5C4331] leading-relaxed">{testSeleccionado.descripcion}</p>
                {testSeleccionado.observaciones && (
                  <p className="text-xs italic text-[#7B4D29] mt-2 pt-2 border-t border-[#EDE6DC]">
                    Observaciones: "{testSeleccionado.observaciones}"
                  </p>
                )}
              </div>

              {/* Desglose de los 15 Reactivos */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-3">
                  Respuestas a los 15 Ítems de la Escala
                </h4>
                <div className="space-y-2">
                  {PREGUNTAS_GDS15.map((p) => {
                    const resp = testSeleccionado.respuestas?.find(
                      (r) => r.seccion.toUpperCase() === p.id.toUpperCase()
                    );
                    const respondioSi = resp?.valor === 1;
                    const puntos = p.invertida
                      ? (respondioSi ? 0 : 1)
                      : (respondioSi ? 1 : 0);

                    return (
                      <div
                        key={p.id}
                        className="p-3 bg-white rounded-xl border border-[#DDD0BF] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-[#EDE6DC] text-[#7B4D29] font-black text-[11px] flex items-center justify-center shrink-0">
                            {p.numero}
                          </span>
                          <div>
                            <span className="font-bold text-[#2B1D14] block">{p.titulo}</span>
                            {resp?.nota && (
                              <span className="text-[11px] text-[#691C32] italic block mt-0.5">
                                Nota: "{resp.nota}"
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                          <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#DDD0BF] font-extrabold text-[#2B1D14]">
                            {respondioSi ? 'Sí' : 'No'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${puntos === 1 ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]' : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                            }`}>
                            {puntos} pt{puntos !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Metadatos Clínicos */}
              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Paciente</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idPaciente || idPaciente}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluador</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idGeriatra || idGeriatra}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluación</span>
                  <span className="font-bold text-[#2B1D14]">Test #{testSeleccionado.numeroEvaluacion ?? testSeleccionado.idTest}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Folio Clínico</span>
                  <span className="font-mono font-bold text-[#2B1D14]">{testSeleccionado.folio || (testSeleccionado.idTest ? `GDS15-${String(testSeleccionado.idTest).padStart(4, '0')}` : 'Asignando...')}</span>
                </div>
              </div>
            </div>

            {/* Pie */}
            <div className="p-4 sm:p-5 border-t border-[#DDD3C4] bg-[#FAF7F2] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3.5 py-2 rounded-lg border-2 border-[#DDD0BF] bg-white hover:bg-[#F3ECE1] text-[#2B1D14] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir Resumen</span>
              </button>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] text-white rounded-lg text-xs sm:text-sm font-bold transition-all shadow-md cursor-pointer"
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
