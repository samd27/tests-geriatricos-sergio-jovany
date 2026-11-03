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
  token: string;
  onNuevaEvaluacion: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token,
  onNuevaEvaluacion,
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
    <div className="min-h-screen bg-[#F5F1EB] py-6 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Cabecera de Retorno y Contexto del Paciente */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => (window.location.href = '/sesion')}
              className="tap-target inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-md text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4 text-[#7B4D29]" />
              <span>Volver a Sesión</span>
            </button>
            <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold text-[#2B1D14]">
              <User className="w-4 h-4 text-[#7B4D29]" />
              Paciente: <strong className="font-extrabold text-[#2B1D14]">{idPaciente}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cargarHistorial}
              disabled={cargando}
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#DDD0BF] text-[#3C2415] rounded-md text-xs font-bold transition-all cursor-pointer shadow-xs disabled:opacity-50"
              title="Actualizar listado de historial"
            >
              <RotateCw className={`w-3.5 h-3.5 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#3C2415] hover:bg-[#4F321F] text-white rounded-md text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4 text-[#B38E5D]" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>

        {/* Tarjeta de Título Principal */}
        <div className="bg-[#FAF7F2] border border-[#DDD0BF] rounded-2xl p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5A3A25] text-white border border-[#C8AD8D] flex items-center justify-center shrink-0 shadow-xs">
              <Heart className="w-5 h-5 text-[#FAF7F2]" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                Expediente Clínico · Valoración Afectiva
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#2B1D14] tracking-tight">
                Historial Clínico: Escala Geriátrica de Depresión (GDS-15)
              </h1>
              <p className="text-xs sm:text-sm text-[#5C4331] mt-1">
                Evolución longitudinal de síntomas afectivos según las pautas oficiales del Instituto Nacional de Geriatría (INGER).
              </p>
            </div>
          </div>
        </div>

        {/* Estado de Carga / Error */}
        {cargando && (
          <div className="bg-white rounded-2xl border border-[#DDD0BF] p-12 text-center shadow-xs">
            <div className="inline-block w-8 h-8 border-3 border-[#7B4D29] border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-bold text-[#5C4331]">Cargando historial de evaluaciones...</p>
          </div>
        )}

        {error && !cargando && (
          <div className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-2xl p-6 text-center text-[#991B1B]">
            <p className="font-bold text-sm mb-2">{error}</p>
            <button
              type="button"
              onClick={cargarHistorial}
              className="tap-target px-4 py-2 bg-white border border-[#FCA5A5] rounded-xl text-xs font-bold hover:bg-[#FEF2F2] cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Listado de Evaluaciones */}
        {!cargando && !error && historial.length === 0 && (
          <div className="bg-white rounded-2xl border border-[#DDD0BF] p-12 text-center shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#FAF7F2] border border-[#DDD0BF] mx-auto flex items-center justify-center text-[#7B4D29]">
              <History className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#2B1D14]">Sin evaluaciones registradas</h3>
            <p className="text-xs sm:text-sm text-[#6A5648] max-w-md mx-auto">
              El paciente <strong className="text-[#2B1D14]">{idPaciente}</strong> aún no cuenta con evaluaciones históricas de GDS-15.
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target inline-flex items-center gap-2 px-5 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] text-white font-extrabold rounded-xl text-sm transition-all shadow-md cursor-pointer mt-2"
            >
              <PlusCircle className="w-4 h-4 text-[#B38E5D]" />
              <span>Realizar Primera Evaluación</span>
            </button>
          </div>
        )}

        {!cargando && !error && historial.length > 0 && (
          <div className="space-y-3">
            {historial.map((test) => {
              const badge = getBadgeCategoria(test.categoriaDepresion);
              const BadgeIcon = badge.icono;
              return (
                <article
                  key={test.idTest}
                  className="bg-white border-2 border-[#DDD0BF] hover:border-[#8D5B36] rounded-2xl p-4 sm:p-5 transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="bg-[#FAF7F2] border border-[#D5C9B8] px-3 py-2 rounded-xl text-center shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29] block">
                        Folio
                      </span>
                      <span className="text-sm font-mono font-black text-[#2B1D14]">
                        #{test.idTest}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs sm:text-sm font-extrabold text-[#2B1D14] flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#7B4D29]" />
                          {test.fechaCreacion}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-xs font-black ${badge.clase}`}>
                          <BadgeIcon className="w-3.5 h-3.5" />
                          <span>{badge.texto} ({test.puntuacionTotal}/15 pts)</span>
                        </span>
                      </div>
                      <p className="text-xs text-[#5C4331] leading-relaxed">
                        {test.interpretacion}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => abrirDetalle(test.idTest)}
                    disabled={cargandoDetalle}
                    className="tap-target px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs self-end sm:self-auto shrink-0"
                  >
                    <span>Ver Detalle Completo</span>
                    <ChevronRight className="w-4 h-4 text-[#7B4D29]" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Detalle Completo del Test Histórico */}
      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
            {/* Cabecera */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl border bg-white border-[#DDD0BF] text-[#7B4D29] shadow-xs">
                  <Heart className="w-5 h-5 text-[#691C32]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    Detalle Clínico de Evaluación #{testSeleccionado.idTest}
                  </h3>
                  <p className="text-xs text-[#6A5648]">
                    Fecha: {testSeleccionado.fechaCreacion} · Paciente: {testSeleccionado.idPaciente} · Evaluador: {testSeleccionado.idGeriatra}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-xl transition-colors cursor-pointer"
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
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                            puntos === 1 ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]' : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                          }`}>
                            {puntos} pt{puntos !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pie */}
            <div className="p-4 bg-[#EDE6DC] border-t border-[#DDD3C4] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-xs font-bold text-[#3C2415] cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir Detalle</span>
              </button>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] text-white font-bold rounded-xl text-xs sm:text-sm cursor-pointer"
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

