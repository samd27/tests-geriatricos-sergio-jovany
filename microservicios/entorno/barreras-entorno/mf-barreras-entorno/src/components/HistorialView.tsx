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
  ShieldCheck,
  ShieldAlert,
  Home,
  Bus,
  Footprints,
  Activity,
  Users,
  X,
  FileText,
  Printer
} from 'lucide-react';
import { BarrerasApiService } from '../services/barrerasService';
import { HistorialItem, TestDetalleResponse } from '../types/barreras.types';
import { CATALOGO_DIMENSIONES, esPreguntaConBarrera } from '../data/catalogoPreguntas';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_BARRERAS: FranjaClinica[] = [
  {
    min: 1,
    max: 5,
    etiqueta: 'Presencia de barreras',
    rangoTexto: '1-5 áreas',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 0.99,
    etiqueta: 'Sin barreras',
    rangoTexto: '0 áreas',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
];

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
  idGeriatra = 'Evaluador',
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
      const data = await BarrerasApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
      if (data && data.length > 0) {
        Promise.allSettled(
          data.slice(0, 15).map((item) => BarrerasApiService.obtenerDetalle(item.idTest, token))
        ).then((results) => {
          const map: Record<number, TestDetalleResponse> = {};
          results.forEach((res) => {
            if (res.status === 'fulfilled' && res.value) {
              map[res.value.idTest] = res.value;
            }
          });
          setDetallesMap((prev) => ({ ...prev, ...map }));
        });
      }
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
    try {
      setCargandoDetalle(true);
      const detalle = await BarrerasApiService.obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const getBadgeInterpretacion = (interpretacion: string) => {
    const lower = (interpretacion || '').toLowerCase();
    if (lower.includes('alto') || lower.includes('significativas') || lower.includes('severo')) {
      return {
        clase: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
        icono: AlertTriangle,
      };
    }
    if (lower.includes('moderado') || lower.includes('riesgo') || lower.includes('presencia')) {
      return {
        clase: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
        icono: ShieldAlert,
      };
    }
    return {
      clase: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
      icono: ShieldCheck,
    };
  };

  const tienePresenciaBarreras = (item: HistorialItem) => {
    return (
      Boolean(item.barrerasMovilidadDomicilio) ||
      Boolean(item.barrerasMovilidadExterior) ||
      Boolean(item.barrerasMovilidadTransporte) ||
      item.barrerasActividadFisica === 'PRESENCIA' ||
      item.barrerasDispositivosAuxiliares === 'PRESENCIA' ||
      (item.interpretacion || '').toLowerCase().includes('presencia')
    );
  };

  const contarAreasConBarreras = (item: HistorialItem): number => {
    const count = [
      Boolean(item.barrerasMovilidadDomicilio),
      Boolean(item.barrerasMovilidadExterior),
      Boolean(item.barrerasMovilidadTransporte),
      item.barrerasActividadFisica === 'PRESENCIA',
      item.barrerasDispositivosAuxiliares === 'PRESENCIA',
    ].filter(Boolean).length;
    return Math.max(count, tienePresenciaBarreras(item) ? 1 : 0);
  };

  const getIconoDimension = (dimId: string) => {
    switch (dimId) {
      case 'domicilio':
        return Home;
      case 'exterior':
        return Footprints;
      case 'actividad_fisica':
        return Activity;
      case 'social':
        return Users;
      case 'transporte':
        return Bus;
      case 'auxiliares':
        return ShieldAlert;
      default:
        return FileText;
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col justify-between">
      <div>
        {/* 1. Pleca Superior de Identidad Institucional (Top Bar fija con botón Menú, logo, paciente y evaluador) */}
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

                    {/* Lado derecho: Paciente y Evaluador */}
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
                    </div>

                    {/* 2. Sub-cabecera Arena / Título de Historial y Acciones */}
                    <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6 shadow-xs">
                      <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                            Expediente Clínico · Estándar EC0964
                          </span>
                          <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                            Historial Clínico de Barreras del Entorno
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

                  {/* Contenido Principal */}
                  <main className="max-w-5xl mx-auto px-4 sm:px-6">
                    {/* Métricas Resumen */}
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
                              const badge = getBadgeInterpretacion(historial[0]?.interpretacion || '');
                              const IconoBadge = badge.icono;
                              return (
                                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                                  <IconoBadge className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate max-w-[200px]" title={historial[0]?.interpretacion}>
                                    {historial[0]?.interpretacion || 'Sin diagnóstico'}
                                  </span>
                                </span>
                              );
                            })()}
                          </div>
                          <span className="text-xs text-[#6A5648] mt-1 block">
                            Nivel de barreras detectado
                          </span>
                        </div>
                        </div>

                        <EvolucionChart
                          puntos={historial.map((h) => ({
                            idTest: h.idTest,
                            numeroEvaluacion: h.numeroEvaluacion,
                            folio: h.folio,
                            fechaCreacion: h.fechaCreacion,
                            puntuacionTotal: contarAreasConBarreras(h),
                            categoriaKey: tienePresenciaBarreras(h) ? 'PRESENCIA' : 'AUSENCIA',
                            categoriaTexto: tienePresenciaBarreras(h) ? 'Presencia de Barreras' : 'Ausencia de Barreras',
                          }))}
                          titulo="Evolución de Barreras del Entorno"
                          minPuntos={0}
                          maxPuntos={5}
                          unidadPuntos="áreas"
                          mayorPuntajeEsMejor={false}
                          franjas={FRANJAS_BARRERAS}
                          umbralesCorte={[1]}
                          cargandoDetalle={cargandoDetalle}
                          onSelectTest={abrirDetalle}
                        />
                      </>
                    )}

                    {/* Estado de Carga */}
                    {cargando && (
                      <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-12 text-center shadow-sm">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#3C2415] border-t-transparent mb-3" />
                        <p className="text-sm font-bold text-[#3C2415]">Consultando expediente clínico...</p>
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
                          <FileText className="w-8 h-8 text-[#7B4D29]" />
                        </div>
                        <h2 className="text-lg font-extrabold text-[#2B1D14] mb-1">
                          No hay evaluaciones registradas
                        </h2>
                        <p className="text-xs sm:text-sm text-[#5C4331] max-w-md mx-auto mb-6">
                          El paciente <strong className="text-[#2B1D14]">{idPaciente}</strong> no tiene historial previo en el instrumento de Barreras del Entorno y Movilidad.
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
                          const hayBarreras = tienePresenciaBarreras(item);
                          const badge = getBadgeInterpretacion(
                            hayBarreras ? 'presencia' : 'ausencia'
                          );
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
                                    {hayBarreras ? 'Presencia de barreras identificadas en el entorno' : 'Sin presencia evidente de barreras en el entorno'}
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

                {/* 3. Pie de Plataforma Institucional Idéntico al Formulario */}
                <footer
                  className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6"
                  style={{ paddingBottom: 'max(1rem, calc(1rem + env(safe-area-inset-bottom, 0px)))' }}
                >
                  <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
                    <div>
                      <strong className="text-[#2B1D14]">Plataforma de Valoración Geriátrica Integral</strong>
                      <p className="text-[11px] text-[#6A5648] mt-0.5">
                        Alineada a los criterios y metodologías de la Guía de Instrumentos de Evaluación Geriátrica Integral.
                      </p>
                    </div>
                    <div>
                      <span>
                        Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong>
                      </span>
                    </div>
                  </div>
                </footer>

                {/* Modal de Detalle Completo (Estilo Institucional ResumenModal) */}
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
                    <div className="bg-[#FAF7F2] rounded-2xl shadow-2xl border border-[#DDD0BF] max-w-3xl w-full max-h-[90dvh] flex flex-col overflow-hidden">
                      {/* Cabecera del Modal (Mismo diseño institucional que Resultado Clínico Preliminar) */}
                      <div className="p-4 sm:p-5 border-b border-[#DDD0BF] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
                        <div className="flex items-center gap-3 min-w-0 pr-1">
                          <div className="p-2.5 rounded-xl border border-[#D5C9B8] bg-[#EDE6DC] text-[#7B4D29] flex items-center justify-center shadow-xs shrink-0">
                            <FileText className="w-5 h-5 text-[#7B4D29]" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 id="modal-historial-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug">
                                Detalle de Evaluación · Test #{testSeleccionado.numeroEvaluacion ?? testSeleccionado.idTest}
                              </h3>
                              {testSeleccionado.folio && (
                                <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2 py-0.5 rounded border border-[#C9BBA7]">
                                  Folio: {testSeleccionado.folio}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#6A5648] leading-normal break-words">
                              Paciente: <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.idPaciente}</strong> • Fecha:{' '}
                              <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.fechaCreacion}</strong>
                              {testSeleccionado.idGeriatra && (
                                <span> • Evaluador: <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.idGeriatra}</strong></span>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setTestSeleccionado(null)}
                          aria-label="Cerrar modal de detalle"
                          className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
                        {/* Desglose Organizado por Áreas Clínicas */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between pb-1 border-b border-[#DDD0BF]">
                            <h4 className="text-xs sm:text-sm font-extrabold text-[#7B4D29] uppercase tracking-wider">
                              Desglose de Preguntas por Área (EC0964)
                            </h4>
                            <span className="text-xs text-[#6A5648] font-medium">
                              {testSeleccionado.respuestas?.length || 0} reactivos evaluados
                            </span>
                          </div>

                          {CATALOGO_DIMENSIONES.map((dim) => {
                            const respuestasArea = (testSeleccionado.respuestas || []).filter((r) =>
                              dim.preguntas.some((p) => p.id === r.seccion)
                            );

                            if (respuestasArea.length === 0) return null;

                            const totalPreguntasArea = respuestasArea.length;
                            const barrerasArea = respuestasArea.filter((r) =>
                              esPreguntaConBarrera(r.seccion, r.valor)
                            ).length;
                            const DimIcon = getIconoDimension(dim.id);

                            return (
                              <div
                                key={dim.id}
                                className="bg-white rounded-xl border-2 border-[#DDD0BF] overflow-hidden shadow-xs"
                              >
                                {/* Cabecera del Área con Recuento (ej. 3/5) */}
                                <div className="bg-[#FAF7F2] px-4 py-3 border-b-2 border-[#DDD0BF] flex items-center justify-between flex-wrap gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-[#EFE8DC] border border-[#D5C9B8] flex items-center justify-center shrink-0">
                                      <DimIcon className="w-4 h-4 text-[#7B4D29]" aria-hidden="true" />
                                    </div>
                                    <div className="min-w-0">
                                      <h5 className="text-xs sm:text-sm font-bold text-[#2B1D14] truncate">
                                        {dim.titulo}
                                      </h5>
                                      <p className="text-[11px] text-[#6A5648] hidden sm:block truncate">
                                        {dim.descripcion}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Recuento por Área */}
                                  <span
                                    className={`px-2.5 py-1 rounded-md text-xs font-bold shrink-0 border ${barrerasArea > 0
                                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                        : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                      }`}
                                  >
                                    {barrerasArea}/{totalPreguntasArea} {barrerasArea === 1 ? 'barrera' : 'barreras'}
                                  </span>
                                </div>

                                {/* Lista de Preguntas del Área */}
                                <div className="divide-y divide-[#EFE8DC]">
                                  {respuestasArea.map((resp, pIdx) => {
                                    const config = dim.preguntas.find((p) => p.id === resp.seccion);
                                    const textoPregunta = config?.texto || resp.seccion;
                                    const tieneBarrera = esPreguntaConBarrera(resp.seccion, resp.valor);

                                    return (
                                      <div
                                        key={pIdx}
                                        className="p-3.5 flex items-start justify-between text-xs hover:bg-[#FDFBF7] transition-colors gap-3"
                                      >
                                        <div className="flex-1 pr-2">
                                          <span className="font-semibold text-[#2B1D14] block leading-relaxed">
                                            <span className="font-bold text-[#7B4D29] mr-1.5">{pIdx + 1}.</span>
                                            {textoPregunta}
                                          </span>
                                          {resp.nota && (
                                            <span className="text-[#7B5E43] italic block mt-1 text-[11px]">
                                              Nota clínica: {resp.nota}
                                            </span>
                                          )}
                                        </div>

                                        <span
                                          className={`px-2.5 py-0.5 rounded-md text-xs font-semibold shrink-0 border ${tieneBarrera
                                              ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                              : resp.valor === -1
                                                ? 'bg-[#EFE8DC] text-[#3C2415] border-[#C4B5A0]'
                                                : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                            }`}
                                        >
                                          {tieneBarrera ? 'Con barrera' : resp.valor === -1 ? 'No aplica' : 'Sin barrera'}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}

                          {/* Observaciones Adicionales si existen */}
                          {testSeleccionado.resultado?.otrasBarreras && testSeleccionado.resultado.otrasBarreras.trim().length > 0 && (
                            <div className="p-4 bg-white rounded-xl border-2 border-[#DDD0BF]">
                              <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block mb-1">
                                Otras Barreras Reportadas
                              </span>
                              <p className="text-xs sm:text-sm text-[#2B1D14] leading-relaxed">
                                {testSeleccionado.resultado.otrasBarreras}
                              </p>
                            </div>
                          )}

                          {/* Si no hubo ninguna respuesta */}
                          {(!testSeleccionado.respuestas || testSeleccionado.respuestas.length === 0) && (
                            <div className="p-6 text-center text-[#6A5648] text-xs bg-white rounded-xl border-2 border-[#DDD0BF]">
                              No hay respuestas detalladas para esta evaluación.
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
                              <span className="font-mono font-bold text-[#2B1D14]">{testSeleccionado.folio || (testSeleccionado.idTest ? `BARR-${String(testSeleccionado.idTest).padStart(4, '0')}` : 'Asignando...')}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Modal Footer */}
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
