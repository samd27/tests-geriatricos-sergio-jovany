import React, { useEffect, useState } from 'react';
import {
  Calendar,
  User,
  History,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  ChevronRight,
  X,
  Printer,
  PlusCircle,
  LucideIcon,
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse, NivelRiesgoCarg } from '../types/carg.types';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_CARG: FranjaClinica[] = [
  {
    min: 4,
    max: 8,
    etiqueta: 'Frágil · Alto riesgo',
    rangoTexto: '4-8 dominios',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
  {
    min: 2,
    max: 3.99,
    etiqueta: 'Vulnerable · Riesgo moderado',
    rangoTexto: '2-3 dominios',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 1.99,
    etiqueta: 'Robusto · Bajo riesgo',
    rangoTexto: '0-1 dominios',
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
  nombreInstrumento?: string;
  dominioTexto?: string;
  descripcionTest?: string;
  origen?: 'shell' | 'test' | 'modal';
  obtenerHistorial: (idPaciente: string, token?: string, page?: number, size?: number) => Promise<HistorialItem[]>;
  obtenerDetalle: (idTest: number, token?: string) => Promise<TestDetalleResponse>;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

const getBadgeCarg = (nivel: NivelRiesgoCarg): EstiloBadgeHistorial => {
  switch (nivel) {
    case 'BAJO_RIESGO':
      return {
        clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        icono: CheckCircle2,
        texto: 'Robusto · Bajo Riesgo',
      };
    case 'RIESGO_MODERADO':
      return {
        clase: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        icono: AlertTriangle,
        texto: 'Vulnerable · Moderado',
      };
    case 'ALTO_RIESGO':
    default:
      return {
        clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        icono: ShieldAlert,
        texto: 'Frágil · Alto Riesgo',
      };
  }
};

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'Evaluador',
  token,
  nombrePaciente,
  edadPaciente,
  nombreInstrumento = 'Historial: Evaluación Geriátrica Práctica (CARG)',
  dominioTexto = 'Registro Longitudinal · ASCO / CARG / SIOG Oncogeriatría',
  descripcionTest = 'evaluaciones geriátricas prácticas CARG',
  origen = 'shell',
  obtenerHistorial,
  obtenerDetalle,
  onNuevaEvaluacion,
  onVolver,
}) => {
  const [items, setItems] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<TestDetalleResponse | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [modalDetalleAbierto, setModalDetalleAbierto] = useState<boolean>(false);

  const cargar = () => {
    setCargando(true);
    setError(null);
    obtenerHistorial(idPaciente, token)
      .then((data) => {
        setItems(data || []);
      })
      .catch((err) => {
        setError(err.message || 'Error al cargar el historial clínico');
      })
      .finally(() => {
        setCargando(false);
      });
  };

  useEffect(() => {
    cargar();
  }, [idPaciente, token]);

  const verDetalle = async (idTest: number) => {
    setCargandoDetalle(true);
    try {
      const data = await obtenerDetalle(idTest, token);
      setDetalle(data);
      setModalDetalleAbierto(true);
    } catch (err: any) {
      alert(`No se pudo obtener el detalle del test: ${err.message}`);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const handleRetorno = () => {
    if (origen === 'shell') {
      window.location.href = '/sesion';
    } else if (onVolver) {
      onVolver();
    }
  };

  const textoRetorno = origen === 'shell' ? 'Menú' : 'Volver a evaluación';

  // Métricas resumen
  const totalEvaluaciones = items.length;
  const ultimaEvaluacion = items[0];
  const estiloReciente = ultimaEvaluacion ? getBadgeCarg(ultimaEvaluacion.nivelRiesgo) : null;

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14]">
      {/* 1. Top Bar del Historial (Idéntica a HeaderEvaluacion) */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleRetorno}
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
              title={origen === 'shell' ? 'Regresar al Menú de Instrumentos' : 'Volver al formulario de evaluación'}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span>{textoRetorno}</span>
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

      {/* 2. Sub-cabecera Arena / Título de Historial */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              {dominioTexto}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              {nombreInstrumento}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C4331] mt-1">
              Registro histórico y evolutivo de {descripcionTest} para el expediente {idPaciente}.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={cargar}
              disabled={cargando}
              className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
              title="Recargar historial"
            >
              <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-3.5 py-2 bg-[#3C2415] hover:bg-[#4F321F] text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
              title="Iniciar nueva evaluación para este paciente"
            >
              <PlusCircle className="w-4 h-4 text-[#C8AD8D]" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contenido principal del historial */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
        {/* 3 Tarjetas de métricas resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block mb-1">
              Total de Evaluaciones
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#2B1D14] tabular-nums">
                {totalEvaluaciones}
              </span>
              <span className="text-xs text-[#5C4331] font-semibold">registradas</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block mb-1">
              Última Valoración
            </span>
            <div className="text-sm font-extrabold text-[#2B1D14] flex items-center gap-1.5 mt-1">
              <Calendar className="w-4 h-4 text-[#7B4D29]" />
              <span>{ultimaEvaluacion?.fechaCreacion || 'Sin registros previos'}</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block mb-1">
              Estratificación Reciente
            </span>
            {ultimaEvaluacion && estiloReciente ? (
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${estiloReciente.clase}`}>
                  {estiloReciente.texto}
                </span>
                <span className="text-xs text-[#5C4331] font-bold">
                  ({ultimaEvaluacion.puntuacionTotal} dominios)
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#8C7A6B] italic mt-1 block">Sin datos recientes</span>
            )}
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
              categoriaTexto: getBadgeCarg(h.nivelRiesgo).texto,
            }))}
            titulo="Evolución de Dominios Comprometidos (CARG/ASCO)"
            minPuntos={0}
            maxPuntos={8}
            unidadPuntos="dominios"
            mayorPuntajeEsMejor={false}
            franjas={FRANJAS_CARG}
            umbralesCorte={[2, 4]}
            cargandoDetalle={cargandoDetalle}
            onSelectTest={verDetalle}
          />
        )}

        {/* Estado de carga o error */}
        {cargando && (
          <div className="p-12 text-center text-[#5C4331] font-medium">
            <RotateCw className="w-8 h-8 animate-spin mx-auto text-[#7B4D29] mb-3" />
            <p>Cargando evaluaciones históricas del paciente...</p>
          </div>
        )}

        {error && !cargando && (
          <div className="p-6 bg-[#FEF2F2] border-2 border-[#FECACA] rounded-xl text-center text-[#991B1B] my-4">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-[#DC2626]" />
            <strong className="block font-bold">No se pudo cargar el historial</strong>
            <p className="text-xs mt-1">{error}</p>
          </div>
        )}

        {/* Lista de evaluaciones históricas */}
        {!cargando && !error && items.length === 0 && (
          <div className="p-12 bg-white border-2 border-dashed border-[#DDD0BF] rounded-2xl text-center my-6">
            <History className="w-12 h-12 mx-auto text-[#C4B5A0] mb-3" />
            <h3 className="text-base font-extrabold text-[#2B1D14]">Sin evaluaciones previas</h3>
            <p className="text-xs text-[#5C4331] mt-1 max-w-md mx-auto">
              El paciente {idPaciente} no cuenta con registros históricos de CARG. Pulse el botón inferior para iniciar su primera valoración.
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="mt-4 px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-sm"
            >
              <PlusCircle className="w-4 h-4 text-[#C8AD8D]" />
              <span>Comenzar Primera Evaluación</span>
            </button>
          </div>
        )}

        {!cargando && !error && items.length > 0 && (
          <div className="space-y-3">
            {items.map((item) => {
              const badge = getBadgeCarg(item.nivelRiesgo);
              const BadgeIcono = badge.icono;

              return (
                <div
                  key={item.idTest}
                  onClick={() => verDetalle(item.idTest)}
                  className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 active:scale-[0.99]"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#DDD0BF] flex items-center justify-center font-mono font-bold text-xs text-[#7B4D29] shrink-0">
                      #{item.numeroEvaluacion}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold text-[#3C2415] bg-[#EFE8DC] px-2 py-0.5 rounded">
                          {item.folio}
                        </span>
                        <span className="text-xs text-[#8C7A6B] flex items-center gap-1 font-medium">
                          <Calendar className="w-3 h-3 text-[#7B4D29]" />
                          {item.fechaCreacion}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#2B1D14] mt-1">
                        {item.interpretacion}
                      </h4>
                      <p className="text-xs text-[#5C4331] mt-0.5">
                        Déficits detectados: <strong className="text-[#2B1D14]">{item.puntuacionTotal}</strong> dominios geriátricos
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 ${badge.clase}`}>
                      <BadgeIcono className="w-3.5 h-3.5" />
                      <span>{badge.texto}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-[#8C7A6B]" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Detalle de Evaluación Histórica */}
      {modalDetalleAbierto && detalle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-fadeIn"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-2xl bg-[#FAF7F2] rounded-2xl border-2 border-[#D5C9B8] shadow-2xl overflow-hidden my-auto">
            {/* Cabecera */}
            <div className="flex items-start justify-between p-4 sm:p-5 bg-white border-b border-[#DDD0BF]">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                  Detalle de Evaluación Histórica · {detalle.folio}
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-[#2B1D14]">
                  Test #{detalle.numeroEvaluacion} · {detalle.fechaCreacion}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalDetalleAbierto(false)}
                className="tap-target p-2 text-[#7B5235] hover:text-[#2B1D14] hover:bg-[#F3ECE1] rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 max-h-[calc(85vh-130px)] overflow-y-auto text-xs text-[#5C4331]">
              {/* Tarjeta de resultado */}
              <div className="p-4 rounded-xl border-2 bg-white border-[#DDD0BF] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold text-[#7B4D29] uppercase tracking-wider block">
                    Dominios Comprometidos
                  </span>
                  <div className="text-3xl font-extrabold text-[#2B1D14]">
                    {detalle.puntuacionTotal} <span className="text-xs text-[#5C4331] font-semibold">/ 8 dominios</span>
                  </div>
                  <p className="text-xs font-semibold text-[#3C2415] mt-1">{detalle.interpretacion}</p>
                </div>
                <div>
                  <span className="px-3 py-1.5 rounded-lg text-xs font-extrabold border bg-[#FAF7F2] text-[#3C2415] border-[#DDD0BF]">
                    {detalle.nivelRiesgo}
                  </span>
                </div>
              </div>

              {/* Recomendación */}
              <div className="p-3 bg-white border border-[#DDD0BF] rounded-xl">
                <strong className="text-[#3C2415] block mb-0.5">Descripción Clínica:</strong>
                <p>{detalle.descripcion}</p>
              </div>

              {/* Métricas clave */}
              {detalle.resultado && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-white p-2.5 rounded-lg border border-[#EDE6DC] text-center">
                    <span className="text-[10px] text-[#8C7A6B] block">Caídas (6m)</span>
                    <strong className="text-sm text-[#2B1D14]">{detalle.resultado.numCaidas}</strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-[#EDE6DC] text-center">
                    <span className="text-[10px] text-[#8C7A6B] block">Marcha 4m</span>
                    <strong className="text-sm text-[#2B1D14]">
                      {detalle.resultado.tiempoMarcha > 0 ? `${detalle.resultado.tiempoMarcha}s` : 'N/E'}
                    </strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-[#EDE6DC] text-center">
                    <span className="text-[10px] text-[#8C7A6B] block">Mini-Cog</span>
                    <strong className="text-sm text-[#2B1D14]">{detalle.resultado.puntajeMiniCog}/5</strong>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-[#EDE6DC] text-center">
                    <span className="text-[10px] text-[#8C7A6B] block">GDS-5 Ánimo</span>
                    <strong className="text-sm text-[#2B1D14]">{detalle.resultado.puntajeGds5}/5</strong>
                  </div>
                </div>
              )}

              {/* Alertas */}
              {detalle.resultado?.alertas && detalle.resultado.alertas.length > 0 && (
                <div className="p-3 bg-white border border-[#DDD0BF] rounded-xl space-y-1.5">
                  <strong className="text-[#3C2415] block text-xs">Alertas Clínicas Detectadas:</strong>
                  {detalle.resultado.alertas.map((a, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-xs text-[#C2410C]">
                      <span>&bull;</span>
                      <span>{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Observaciones */}
              {detalle.observaciones && (
                <div className="p-3 bg-white border border-[#DDD0BF] rounded-xl text-xs">
                  <strong className="text-[#3C2415] block mb-0.5">Observaciones:</strong>
                  <p>{detalle.observaciones}</p>
                </div>
              )}

              {/* Metadatos 4 columnas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#DDD0BF] text-center">
                <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
                  <span className="text-[10px] text-[#8C7A6B] block">Paciente</span>
                  <strong className="text-[#2B1D14] font-mono">{detalle.idPaciente}</strong>
                </div>
                <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
                  <span className="text-[10px] text-[#8C7A6B] block">Evaluador</span>
                  <strong className="text-[#2B1D14] font-mono">{detalle.idGeriatra}</strong>
                </div>
                <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
                  <span className="text-[10px] text-[#8C7A6B] block">Evaluación</span>
                  <strong className="text-[#2B1D14]">Test #{detalle.numeroEvaluacion}</strong>
                </div>
                <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
                  <span className="text-[10px] text-[#8C7A6B] block">Folio</span>
                  <strong className="text-[#2B1D14] font-mono">{detalle.folio}</strong>
                </div>
              </div>
            </div>

            {/* Pie */}
            <div className="p-3.5 bg-white border-t border-[#DDD0BF] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3.5 py-2 rounded-xl border border-[#DDD0BF] bg-[#FAF7F2] text-[#3C2415] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                onClick={() => setModalDetalleAbierto(false)}
                className="tap-target px-5 py-2 rounded-xl bg-[#3C2415] text-white text-xs font-extrabold cursor-pointer"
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
