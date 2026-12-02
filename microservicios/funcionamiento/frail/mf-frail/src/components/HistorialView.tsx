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
  ChevronRight,
  X,
  Printer,
  LucideIcon,
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse } from '../types/frail.types';
import { CATALOGO_CRITERIOS_FRAIL } from '../data/catalogoCriterios';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_FRAIL: FranjaClinica[] = [
  {
    min: 3,
    max: 5,
    etiqueta: 'Probable fragilidad',
    rangoTexto: '3-5 pts',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
  {
    min: 1,
    max: 2.99,
    etiqueta: 'Pre-fragilidad',
    rangoTexto: '1-2 pts',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 0.99,
    etiqueta: 'Robustez',
    rangoTexto: '0 pts',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
];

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
  origen?: 'shell' | 'test' | 'modal';
  obtenerHistorial: (idPaciente: string, token?: string) => Promise<HistorialItem[]>;
  obtenerDetalle: (idTest: number, token?: string) => Promise<TestDetalleResponse>;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

const getBadgeRiesgo = (nivel: string): EstiloBadgeHistorial => {
  switch (nivel) {
    case 'PROBABLE_FRAGILIDAD':
      return {
        clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        icono: AlertCircle,
        texto: 'Probable Fragilidad',
      };
    case 'PROBABLE_PREFRAGILIDAD':
      return {
        clase: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        icono: AlertTriangle,
        texto: 'Probable Pre-fragilidad',
      };
    case 'ROBUSTEZ':
    default:
      return {
        clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        icono: CheckCircle2,
        texto: 'Sin Fragilidad / Robustez',
      };
  }
};

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra,
  token,
  nombrePaciente,
  edadPaciente,
  origen = 'test',
  obtenerHistorial,
  obtenerDetalle,
  onNuevaEvaluacion,
  onVolver,
}) => {
  const [items, setItems] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de detalle histórico
  const [detalleSeleccionado, setDetalleSeleccionado] = useState<TestDetalleResponse | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);

  const cargarDatos = () => {
    setCargando(true);
    setError(null);
    obtenerHistorial(idPaciente, token)
      .then((data) => {
        setItems(data || []);
      })
      .catch((err) => {
        setError(err.message || 'Error al recuperar el historial de evaluaciones');
      })
      .finally(() => {
        setCargando(false);
      });
  };

  useEffect(() => {
    cargarDatos();
  }, [idPaciente, token]);

  const handleVerDetalle = (idTest: number) => {
    setCargandoDetalle(true);
    obtenerDetalle(idTest, token)
      .then((detalle) => {
        setDetalleSeleccionado(detalle);
      })
      .catch((err) => {
        alert('No fue posible cargar el detalle de la evaluación: ' + err.message);
      })
      .finally(() => {
        setCargandoDetalle(false);
      });
  };

  // Regla 10: Manejador adaptativo único de navegación según el origen
  const handleBotonRegreso = () => {
    if (origen === 'shell') {
      window.location.href = '/sesion';
    } else if (onVolver) {
      onVolver();
    }
  };

  const textoBotonRegreso = origen === 'shell' ? 'Menú Principal' : 'Regresar a evaluación';

  const nombresCriterios: Record<string, string> = {
    FATIGA: '1. Fatiga (Fatigue)',
    RESISTENCIA: '2. Resistencia (Resistance)',
    AEROBICA: '3. Actividad Aeróbica (Aerobic)',
    ENFERMEDADES: '4. Enfermedades (Illnesses)',
    PERDIDA_PESO: '5. Pérdida de Peso (Loss of weight)',
  };

  const ultimaEvaluacion = items.length > 0 ? items[0] : null;

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] pb-16">
      {/* 1. Top Bar fija institucional idéntica a HeaderEvaluacion (Reglas 1, 10, 11) */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBotonRegreso}
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
              title="Regresar"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span>{textoBotonRegreso}</span>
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

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D] shrink-0" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente}</span>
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

      {/* 2. Sub-cabecera Arena / Título y Acciones del Historial (Regla 10 y 12) */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Registro Longitudinal · Dominio de Funcionamiento (INGER Anexo 10)
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#2B1D14] tracking-tight">
              Historial de Evaluaciones: Escala FRAIL
            </h1>
            <p className="text-xs text-[#5C4331] mt-1 font-medium">
              Registro evolutivo de detección de fragilidad y pre-fragilidad aplicado al paciente {idPaciente}.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={cargarDatos}
              disabled={cargando}
              className="tap-target px-3 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              title="Actualizar historial"
            >
              <RotateCw className={`w-3.5 h-3.5 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <PlusCircle className="w-4 h-4 text-white" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* 3. Tarjetas de Métricas Resumen (Regla 13) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          <div className="p-4 rounded-xl bg-white border border-[#DDD0BF] shadow-2xs">
            <span className="text-[11px] font-bold text-[#7B4D29] uppercase tracking-wider block">
              Total de Evaluaciones
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-[#2B1D14] tabular-nums">
                {items.length}
              </span>
              <span className="text-xs font-semibold text-[#5C4331]">registros</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#DDD0BF] shadow-2xs">
            <span className="text-[11px] font-bold text-[#7B4D29] uppercase tracking-wider block">
              Última Valoración
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-sm sm:text-base font-extrabold text-[#2B1D14]">
                {ultimaEvaluacion ? ultimaEvaluacion.fechaCreacion : 'Sin registros'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#DDD0BF] shadow-2xs">
            <span className="text-[11px] font-bold text-[#7B4D29] uppercase tracking-wider block">
              Diagnóstico Reciente
            </span>
            <div className="mt-1">
              {ultimaEvaluacion ? (
                (() => {
                  const badge = getBadgeRiesgo(ultimaEvaluacion.nivelRiesgo);
                  return (
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-black border ${badge.clase}`}>
                        {badge.texto}
                      </span>
                      <span className="text-xs font-bold text-[#2B1D14]">
                        ({ultimaEvaluacion.puntuacionTotal} / 5 pts)
                      </span>
                    </div>
                  );
                })()
              ) : (
                <span className="text-xs font-semibold text-[#8C7A6B]">N/A</span>
              )}
            </div>
          </div>
        </div>

        {!cargando && !error && items.length > 0 && (
          <EvolucionChart
            puntos={items.map((h) => ({
              idTest: h.idTest,
              numeroEvaluacion: h.numeroEvaluacion,
              folio: h.folio,
              fechaCreacion: h.fechaCreacion,
              puntuacionTotal: h.puntuacionTotal,
              categoriaKey: h.nivelRiesgo,
              categoriaTexto: getBadgeRiesgo(h.nivelRiesgo).texto,
            }))}
            titulo="Evolución de Fragilidad (FRAIL)"
            minPuntos={0}
            maxPuntos={5}
            unidadPuntos="pts"
            mayorPuntajeEsMejor={false}
            franjas={FRANJAS_FRAIL}
            umbralesCorte={[1, 3]}
            cargandoDetalle={cargandoDetalle}
            onSelectTest={handleVerDetalle}
          />
        )}

        {/* 4. Lista de Evaluaciones Históricas */}
        {cargando ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-[#DDD0BF]">
            <RotateCw className="w-8 h-8 animate-spin text-[#7B4D29] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#5C4331]">Cargando historial de la Escala FRAIL...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#991B1B]">
            <p className="text-sm font-bold">{error}</p>
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border-2 border-dashed border-[#DDD0BF]">
            <History className="w-10 h-10 text-[#C4B5A0] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#2B1D14] mb-1">
              No hay evaluaciones de la Escala FRAIL registradas
            </h3>
            <p className="text-xs text-[#5C4331] max-w-md mx-auto mb-4">
              Este paciente aún no cuenta con registros de valoración de fragilidad en el sistema.
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Iniciar Primera Evaluación</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const badge = getBadgeRiesgo(item.nivelRiesgo);
              const Icono = badge.icono;
              const folioFinal = item.folio || `FRAIL-${String(item.idTest).padStart(4, '0')}`;
              const numEval = item.numeroEvaluacion || 1;

              return (
                <div
                  key={item.idTest}
                  onClick={() => handleVerDetalle(item.idTest)}
                  className="p-4 rounded-xl bg-white border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC] shrink-0 text-[#3C2415] font-mono font-black text-xs">
                      #{numEval}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-black text-[#3C2415] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#E8DEC8]">
                          {folioFinal}
                        </span>
                        <span className="text-xs text-[#8C7A6B]">·</span>
                        <div className="flex items-center gap-1 text-xs text-[#5C4331] font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                          <span>{item.fechaCreacion}</span>
                        </div>
                        <span className="text-xs text-[#8C7A6B]">·</span>
                        <span className="text-xs text-[#5C4331] font-medium">
                          Evaluador: {item.idGeriatra}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-extrabold border ${badge.clase}`}>
                          <Icono className="w-3.5 h-3.5" />
                          <span>{badge.texto}</span>
                        </span>
                        <span className="text-xs font-bold text-[#2B1D14]">
                          Puntuación: {item.puntuacionTotal} / 5 pts
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <span className="text-xs font-bold text-[#7B4D29] group-hover:underline hidden sm:inline">
                      Ver Detalle Clínico
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8D5B36] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Modal de Detalle Clínico Histórico (Regla 14: idéntico a ResumenModal) */}
      {detalleSeleccionado && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-2xl bg-[#FAF7F2] rounded-2xl shadow-2xl border-2 border-[#D5C9B8] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#3C2415] text-[#FDFBF7] px-5 py-4 border-b-2 border-[#B38E5D] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#5A3A25] border border-[#C8AD8D]">
                  <History className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                    Detalle de Evaluación Histórica: Escala FRAIL
                  </h2>
                  <p className="text-xs text-[#E5D5C0] font-medium mt-0.5">
                    Folio: {detalleSeleccionado.folio || `FRAIL-${String(detalleSeleccionado.idTest).padStart(4, '0')}`} · Fecha: {detalleSeleccionado.fechaCreacion}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetalleSeleccionado(null)}
                className="p-1.5 rounded-lg text-[#E5D5C0] hover:text-white hover:bg-[#5A3A25] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 max-h-[calc(85vh-130px)] overflow-y-auto">
              {/* Tarjeta de Puntaje */}
              {(() => {
                const badge = getBadgeRiesgo(detalleSeleccionado.nivelRiesgo);
                const Icono = badge.icono;
                return (
                  <div className={`p-4 sm:p-5 rounded-xl border-2 ${badge.clase} flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs`}>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block">
                        Puntuación Registrada
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                          {detalleSeleccionado.puntuacionTotal}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-[#5C4331]">
                          / 5 puntos máximos
                        </span>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-black border ${badge.clase}`}>
                        <Icono className="w-4 h-4" />
                        <span>{badge.texto}</span>
                      </span>
                      <p className="text-xs font-semibold text-[#5C4331] mt-1.5">
                        {detalleSeleccionado.interpretacion}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Respuestas Detalladas de los 5 Criterios */}
              {detalleSeleccionado.respuestas && detalleSeleccionado.respuestas.length > 0 && (
                <div className="bg-white rounded-xl border border-[#DDD0BF] p-4 shadow-2xs">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-3">
                    Respuestas Registradas de la Evaluación
                  </h3>
                  <div className="space-y-2">
                    {detalleSeleccionado.respuestas.map((r) => {
                      const nombre = nombresCriterios[r.seccion] || r.seccion;
                      const esFatiga = r.seccion === 'FATIGA';
                      const sumaPunto = esFatiga ? (r.valor === 1 || r.valor === 2) : (r.valor === 1);

                      return (
                        <div
                          key={r.seccion}
                          className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC] text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#2B1D14]">{nombre}</span>
                            <span
                              className={`px-2 py-0.5 rounded font-black text-[11px] border ${sumaPunto
                                  ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                                  : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                                }`}
                            >
                              {sumaPunto ? 'Criterio Presente (+1 pt)' : 'Sin Criterio (0 pts)'}
                            </span>
                          </div>
                          {r.nota && (
                            <p className="text-[11px] text-[#5C4331] italic mt-1 pl-2 border-l-2 border-[#C8AD8D]">
                              Observación: {r.nota}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Descripción Oficial de la Guía */}
              {detalleSeleccionado.descripcion && (
                <div className="bg-white rounded-xl border border-[#DDD0BF] p-4 shadow-2xs">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-1.5">
                    Pautas de Interpretación Oficial (INGER)
                  </h3>
                  <p className="text-xs text-[#5C4331] leading-relaxed">
                    {detalleSeleccionado.descripcion}
                  </p>
                </div>
              )}

              {/* Observaciones */}
              {detalleSeleccionado.observaciones && (
                <div className="bg-white rounded-xl border border-[#DDD0BF] p-4 shadow-2xs">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-1">
                    Observaciones Clínicas del Registro
                  </h3>
                  <p className="text-xs text-[#2B1D14] italic">
                    "{detalleSeleccionado.observaciones}"
                  </p>
                </div>
              )}

              {/* Cuadrícula de 4 Columnas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <div className="p-2.5 rounded-lg bg-white border border-[#DDD0BF]">
                  <span className="text-[10px] font-bold text-[#7B4D29] uppercase block">Paciente</span>
                  <span className="text-xs font-extrabold text-[#2B1D14] truncate block">
                    {detalleSeleccionado.idPaciente}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-[#DDD0BF]">
                  <span className="text-[10px] font-bold text-[#7B4D29] uppercase block">Evaluador</span>
                  <span className="text-xs font-extrabold text-[#2B1D14] truncate block">
                    {detalleSeleccionado.idGeriatra}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-[#DDD0BF]">
                  <span className="text-[10px] font-bold text-[#7B4D29] uppercase block">Evaluación</span>
                  <span className="text-xs font-extrabold text-[#2B1D14] block">
                    Test #{detalleSeleccionado.numeroEvaluacion || 1}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-[#DDD0BF]">
                  <span className="text-[10px] font-bold text-[#7B4D29] uppercase block">Folio Clínico</span>
                  <span className="text-xs font-mono font-extrabold text-[#2B1D14] truncate block">
                    {detalleSeleccionado.folio || `FRAIL-${String(detalleSeleccionado.idTest).padStart(4, '0')}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#EDE6DC] border-t border-[#DDD0BF] px-5 py-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3.5 py-2 rounded-lg text-xs font-bold bg-[#FAF7F2] hover:bg-[#EFE8DC] border border-[#B38E5D] text-[#3C2415] flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5 text-[#7B4D29]" />
                <span>Imprimir Detalle</span>
              </button>

              <button
                type="button"
                onClick={() => setDetalleSeleccionado(null)}
                className="tap-target px-5 py-2 rounded-lg text-xs font-extrabold bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white shadow-sm transition-all cursor-pointer"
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

