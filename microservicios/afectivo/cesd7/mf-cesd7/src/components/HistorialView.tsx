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
import { Cesd7ApiService } from '../services/cesd7Service';
import { HistorialItem, TestDetalleResponse } from '../types/cesd7.types';
import { PREGUNTAS_CESD7 } from '../data/catalogoPreguntas';

interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token: string;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token,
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
      const data = await Cesd7ApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
    } catch (err: any) {
      console.error('Error al cargar historial CESD-7:', err);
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
      const detalle = await Cesd7ApiService.obtenerDetalle(idTest, token);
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
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1D14] flex flex-col font-sans">
      {/* 1. Pleca Superior Institucional */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {onVolver ? (
              <button
                type="button"
                onClick={onVolver}
                className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                title="Volver a la evaluación en curso"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                <span>Volver a la Evaluación</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { window.location.href = '/sesion'; }}
                className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                title="Regresar a la selección de instrumentos"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                <span>Menú Principal</span>
              </button>
            )}

            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white">
                HISTORIAL DE EVALUACIONES
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide hidden sm:block">
                ESCALA DE DEPRESIÓN CESD-7 · INGER
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sub-cabecera con Acciones */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Registro Longitudinal Afectivo
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              Historial de Evaluaciones CESD-7
            </h1>
            <p className="text-xs text-[#5C4331] mt-1">
              Registro histórico de evaluaciones de depresión aplicadas al paciente{' '}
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
        {cargando && (
          <div className="py-16 text-center text-[#5C4331] space-y-3">
            <div className="w-10 h-10 border-4 border-[#B38E5D] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold">Cargando historial clínico de CESD-7...</p>
          </div>
        )}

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

        {!cargando && !error && historial.length === 0 && (
          <div className="bg-white rounded-2xl border-2 border-dashed border-[#DDD0BF] p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 bg-[#EDE6DC] rounded-2xl flex items-center justify-center mx-auto text-[#7B4D29]">
              <History className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2B1D14]">Sin evaluaciones registradas</h3>
              <p className="text-xs text-[#5C4331] mt-1">
                El paciente <span className="font-semibold">{idPaciente || 'P-001'}</span> aún no cuenta con evaluaciones registradas de la escala CESD-7.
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

        {!cargando && !error && historial.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#5C4331] px-1 font-semibold">
              <span>{historial.length} evaluación{historial.length > 1 ? 'es' : ''} encontrada{historial.length > 1 ? 's' : ''}</span>
              <span>Ordenadas cronológicamente (más recientes primero)</span>
            </div>

            <div className="grid gap-3">
              {historial.map((item) => {
                const badge = getBadgeCategoria(item.categoriaDepresion);
                const IconoBadge = badge.icono;

                return (
                  <article
                    key={item.idTest}
                    onClick={() => abrirDetalle(item.idTest)}
                    className="p-4 sm:p-5 bg-white rounded-2xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-[#EDE6DC] text-[#3C2415] border border-[#C9BBA7] flex items-center justify-center font-black text-sm shrink-0">
                        #{item.idTest}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm sm:text-base text-[#2B1D14]">
                            Evaluación CESD-7
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${badge.clase}`}
                          >
                            <IconoBadge className="w-3 h-3" />
                            {badge.texto}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-[#6A5648] mt-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                            {item.fechaCreacion}
                          </span>
                          {item.idGeriatra && (
                            <span className="inline-flex items-center gap-1 font-medium">
                              <User className="w-3.5 h-3.5 text-[#7B4D29]" />
                              {item.idGeriatra}
                            </span>
                          )}
                        </div>
                        {item.interpretacion && (
                          <p className="text-xs text-[#5C4331] mt-2 line-clamp-2">
                            {item.interpretacion}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#EDE6DC]">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29] block">
                          Puntaje Total
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-[#2B1D14] tabular-nums">
                            {item.puntuacionTotal}
                          </span>
                          <span className="text-xs font-semibold text-[#5C4331]">/ 21 pts</span>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF] flex items-center justify-center text-[#7B4D29] group-hover:bg-[#3C2415] group-hover:text-white transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* 4. Modal de Detalle Completo de una Evaluación Previa */}
      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detalle-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-3xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
            {/* Cabecera */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-[#EDE6DC] border border-[#C9BBA7] text-[#3C2415] flex items-center justify-center shrink-0">
                  <History className="w-5 h-5 text-[#7B4D29]" />
                </div>
                <div>
                  <h3 id="detalle-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    Detalle de Evaluación #{testSeleccionado.idTest}
                  </h3>
                  <p className="text-xs text-[#6A5648]">
                    Escala de Depresión CESD-7 · {testSeleccionado.fechaCreacion}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido con Scroll */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {/* Resumen Superior */}
              {(() => {
                const badge = getBadgeCategoria(testSeleccionado.categoriaDepresion);
                const IconoBadge = badge.icono;
                return (
                  <div className={`p-4 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${badge.clase}`}>
                    <div className="flex items-center gap-3">
                      <IconoBadge className="w-6 h-6 shrink-0" />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider block">
                          Clasificación Clínica
                        </span>
                        <span className="text-base sm:text-lg font-extrabold">
                          {testSeleccionado.interpretacion || badge.texto}
                        </span>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-xs font-bold uppercase tracking-wider block">Puntuación Total</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black tabular-nums">{testSeleccionado.puntuacionTotal}</span>
                        <span className="text-xs font-bold">/ 21 pts</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Ficha Contextual */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-white rounded-xl border border-[#DDD0BF] text-xs">
                <div>
                  <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Paciente</span>
                  <span className="font-extrabold text-[#2B1D14]">{testSeleccionado.idPaciente}</span>
                </div>
                <div>
                  <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Evaluador</span>
                  <span className="font-extrabold text-[#2B1D14]">{testSeleccionado.idGeriatra || 'G-010'}</span>
                </div>
                <div>
                  <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Fecha</span>
                  <span className="font-extrabold text-[#2B1D14]">{testSeleccionado.fechaCreacion}</span>
                </div>
                <div>
                  <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Tipo de Test</span>
                  <span className="font-extrabold text-[#2B1D14]">{testSeleccionado.tipoTest || 'CESD-7'}</span>
                </div>
              </div>

              {/* Detalle por Reactivo */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                  Desglose de los 7 Reactivos Clínicos
                </h4>
                <div className="space-y-2">
                  {PREGUNTAS_CESD7.map((pregunta) => {
                    const resp = testSeleccionado.respuestas?.find((r) => r.seccion === pregunta.id);
                    const valor = resp ? resp.valor : undefined;
                    const opcion = valor !== undefined ? pregunta.opciones.find((o) => o.valor === valor) : undefined;
                    const puntos = valor !== undefined
                      ? (pregunta.invertida ? 3 - valor : valor)
                      : 0;

                    return (
                      <div
                        key={pregunta.id}
                        className="p-3 bg-white rounded-xl border border-[#DDD0BF] flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="w-6 h-6 rounded-md bg-[#EDE6DC] font-bold text-[#3C2415] flex items-center justify-center shrink-0 text-xs">
                            {pregunta.numero}
                          </span>
                          <div>
                            <p className="font-semibold text-[#2B1D14]">{pregunta.titulo}</p>
                            {opcion && (
                              <p className="text-[11px] text-[#7B4D29] mt-0.5">
                                Respuesta: <span className="font-bold">{opcion.texto}</span>
                                {opcion.subtexto && ` (${opcion.subtexto})`}
                              </p>
                            )}
                            {resp?.nota && (
                              <p className="text-[11px] text-[#5C4331] italic mt-0.5">
                                Nota: "{resp.nota}"
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#DDD0BF] font-extrabold text-[#2B1D14] shrink-0">
                          {puntos} pt{puntos !== 1 ? 's' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Observaciones Clínicas */}
              {testSeleccionado.observaciones && (
                <div className="bg-white p-4 rounded-xl border border-[#DDD0BF] space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                    Comentarios u Observaciones Finales
                  </h4>
                  <p className="text-xs text-[#2B1D14] leading-relaxed">
                    {testSeleccionado.observaciones}
                  </p>
                </div>
              )}

              {/* Criterio Clínico INGER */}
              {testSeleccionado.descripcion && (
                <div className="bg-[#EDE6DC]/60 p-4 rounded-xl border border-[#DDD3C4] space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                    Criterio Clínico INGER
                  </h4>
                  <p className="text-xs text-[#5C4331] leading-relaxed">
                    {testSeleccionado.descripcion}
                  </p>
                </div>
              )}
            </div>

            {/* Pie de Acciones */}
            <div
              className="p-4 bg-[#EDE6DC] border-t border-[#DDD3C4] flex items-center justify-between gap-3"
              style={{ paddingBottom: 'max(1rem, calc(1rem + env(safe-area-inset-bottom, 0px)))' }}
            >
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-xs font-bold text-[#3C2415] cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir Detalle</span>
              </button>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-xl text-xs sm:text-sm cursor-pointer shadow-sm"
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

