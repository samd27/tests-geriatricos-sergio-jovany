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
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse } from '../types/braden.types';
import { obtenerDetalleTest, obtenerHistorialPaciente } from '../services/bradenService';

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
  token,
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
      const data = await obtenerHistorialPaciente(idPaciente, 1, 30, token);
      setHistorial(data || []);
    } catch (err: any) {
      console.error('Error al cargar historial Braden:', err);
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
      const detalle = await obtenerDetalleTest(idTest, token);
      setTestSeleccionado(detalle);
      setDetallesMap((prev) => ({ ...prev, [idTest]: detalle }));
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const getBadgeRiesgo = (nivel: string) => {
    switch (nivel) {
      case 'ALTO_RIESGO':
        return {
          clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
          icono: AlertCircle,
          texto: 'Alto Riesgo',
        };
      case 'RIESGO_MEDIO':
        return {
          clase: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
          icono: AlertTriangle,
          texto: 'Riesgo Medio',
        };
      case 'RIESGO_BAJO':
        return {
          clase: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
          icono: ShieldAlert,
          texto: 'Riesgo Bajo',
        };
      case 'SIN_RIESGO':
      default:
        return {
          clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
          icono: CheckCircle2,
          texto: 'Sin Riesgo',
        };
    }
  };

  const nombresCriterios: Record<string, string> = {
    PERCEPCION_SENSORIAL: '1. Percepción Sensorial',
    EXPOSICION_HUMEDAD: '2. Exposición a la Humedad',
    ACTIVIDAD: '3. Actividad Física',
    MOVILIDAD: '4. Movilidad',
    NUTRICION: '5. Nutrición',
    ROCE_PELIGRO_LESIONES: '6. Roce y Peligro de Lesiones',
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      {/* 1. Pleca Superior Institucional */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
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

                {/* 2. Sub-cabecera con Acciones (Exactamente como los demás microfrontends, sin botón de volver a evaluación) */}
                <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6">
                  <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                        Registro Longitudinal · Dominio Funcional
                      </span>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                        Historial de Evaluaciones de Braden
                      </h1>
                      <p className="text-xs text-[#5C4331] mt-1">
                        Registro histórico de evaluaciones de riesgo de úlceras por presión aplicadas al paciente{' '}
                        <span className="font-bold text-[#2B1D14]">{idPaciente || 'P-001'}</span>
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
                            {historial[0]?.fechaCreacion || 'Sin registros'}
                          </p>
                        </div>
                        <span className="text-xs text-[#5C4331] mt-0.5 block">
                          Evaluación más reciente
                        </span>
                      </div>

                      <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                        <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                          Diagnóstico Reciente
                        </span>
                        <div className="mt-1">
                          {(() => {
                            const badge = getBadgeRiesgo(historial[0]?.nivelRiesgo || '');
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
                        <span className="text-xs text-[#5C4331] mt-1 block">
                          Riesgo de úlceras por presión
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Estado de Carga */}
                  {cargando && (
                    <div className="py-16 text-center text-[#5C4331] space-y-3">
                      <div className="w-10 h-10 border-4 border-[#B38E5D] border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-sm font-semibold">Cargando historial clínico de Braden...</p>
                    </div>
                  )}

                  {/* Estado de Error */}
                  {error && !cargando && (
                    <div className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-2xl p-6 text-center text-[#991B1B] max-w-lg mx-auto space-y-3">
                      <AlertTriangle className="w-8 h-8 text-[#DC2626] mx-auto" />
                      <h3 className="font-bold text-base">Error al consultar el historial</h3>
                      <p className="text-xs text-[#7F1D1D]">{error}</p>
                      <button
                        type="button"
                        onClick={cargarHistorial}
                        className="tap-target px-4 py-2 bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Reintentar</span>
                      </button>
                    </div>
                  )}

                  {/* Estado Vacío */}
                  {!cargando && !error && historial.length === 0 && (
                    <div className="bg-white rounded-2xl border-2 border-dashed border-[#DDD0BF] p-10 text-center max-w-lg mx-auto space-y-4">
                      <div className="w-14 h-14 bg-[#EDE6DC] rounded-2xl flex items-center justify-center mx-auto text-[#7B4D29]">
                        <History className="w-7 h-7" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-[#2B1D14]">Sin evaluaciones registradas</h3>
                        <p className="text-xs text-[#5C4331] mt-1">
                          El paciente <span className="font-semibold">{idPaciente || 'P-001'}</span> aún no cuenta con evaluaciones registradas de la Escala de Braden.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onNuevaEvaluacion}
                        className="tap-target px-5 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Realizar Primera Evaluación</span>
                      </button>
                    </div>
                  )}

                  {/* Listado de Evaluaciones Guardadas */}
                  {!cargando && !error && historial.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#5C4331] px-1 font-semibold">
                        <span className="uppercase tracking-wider font-extrabold text-[#7B4D29]">
                          Registros Históricos ({historial.length})
                        </span>
                        <span>Ordenado por fecha más reciente</span>
                      </div>

                      {historial.map((item) => {
                        const badge = getBadgeRiesgo(item.nivelRiesgo);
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
                                  Puntaje obtenido: {item.puntuacionTotal} / 23 puntos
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

                {/* Modal Detalle de Evaluación Histórica */}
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
                      {/* Cabecera del Detalle */}
                      <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-white border border-[#DDD0BF] text-[#7B4D29] shrink-0">
                            <History className="w-5 h-5 text-[#7B4D29]" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base sm:text-lg font-bold text-[#2B1D14]">
                                Detalle de Evaluación · Test #{testSeleccionado.numeroEvaluacion ?? testSeleccionado.idTest}
                              </h3>
                              {testSeleccionado.folio && (
                                <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2 py-0.5 rounded border border-[#C9BBA7]">
                                  Folio: {testSeleccionado.folio}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#5C4331]">
                              Fecha: {testSeleccionado.fechaCreacion} · Paciente: {testSeleccionado.idPaciente}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTestSeleccionado(null)}
                          className="tap-target p-2 text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Contenido del Detalle */}
                      <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
                        {/* Tarjeta de Puntaje */}
                        <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] flex items-center justify-between flex-wrap gap-3">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                              Puntuación Total Obtenida
                            </span>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                              <span className="text-3xl font-extrabold text-[#2B1D14]">{testSeleccionado.puntuacionTotal}</span>
                              <span className="text-xs font-semibold text-[#5C4331]">/ 23 puntos</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {(() => {
                              const badge = getBadgeRiesgo(testSeleccionado.nivelRiesgo);
                              const IconoBadge = badge.icono;
                              return (
                                <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-lg border ${badge.clase}`}>
                                  <IconoBadge className="w-4 h-4 shrink-0" />
                                  <span>{badge.texto}</span>
                                </span>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Respuestas Registradas */}
                        {testSeleccionado.respuestas && testSeleccionado.respuestas.length > 0 && (
                          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF]">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] mb-2.5">
                              Criterios Valorados
                            </h4>
                            <div className="space-y-2">
                              {testSeleccionado.respuestas.map((r, i) => (
                                <div
                                  key={i}
                                  className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF] flex items-start justify-between gap-2 text-xs"
                                >
                                  <div className="flex-1">
                                    <span className="font-bold text-[#2B1D14] block">
                                      {nombresCriterios[r.seccion] || r.seccion}
                                    </span>
                                    {r.nota && (
                                      <p className="text-[11px] text-[#5C4331] italic mt-0.5">
                                        Nota: {r.nota}
                                      </p>
                                    )}
                                  </div>
                                  <span className="font-extrabold text-[#7B4D29] bg-[#EFE8DC] px-2 py-0.5 rounded border border-[#CBBCA7] shrink-0">
                                    {r.valor} pt{r.valor !== 1 ? 's' : ''}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Observaciones generales si existen */}
                        {testSeleccionado.observaciones && (
                          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF] text-xs">
                            <span className="font-bold text-[#2B1D14] block mb-1">Observaciones Generales:</span>
                            <p className="text-[#5C4331] italic">{testSeleccionado.observaciones}</p>
                          </div>
                        )}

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
                            <span className="font-mono font-bold text-[#2B1D14]">{testSeleccionado.folio || (testSeleccionado.idTest ? `BRAD-${String(testSeleccionado.idTest).padStart(4, '0')}` : 'Asignando...')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Pie de Acciones */}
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
