import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Calendar,
  User,
  History,
  PlusCircle,
  RotateCw,
  ArrowLeft,
  AlertTriangle,
  ChevronRight,
  X,
  Printer,
} from 'lucide-react';
import { HistorialItem, TestDetalleResponse } from '../types/diazVeiga.types';
import { obtenerEstiloDiazVeiga } from './ResumenModal';
import { PerfilDescriptivoCard } from './PerfilDescriptivoCard';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_DIAZ_VEIGA: FranjaClinica[] = [
  {
    min: 3,
    max: 4,
    etiqueta: 'Red amplia',
    rangoTexto: '3-4 redes',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
  {
    min: 1,
    max: 2.99,
    etiqueta: 'Red parcial',
    rangoTexto: '1-2 redes',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 0.99,
    etiqueta: 'Sin redes activas',
    rangoTexto: '0 redes',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
];

export interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token?: string;
  nombrePaciente?: string;
  edadPaciente?: number;
  origen?: 'shell' | 'test' | 'modal';
  nombresPreguntas?: Record<string, string>;
  obtenerHistorial: (idPaciente: string, token?: string, page?: number, size?: number) => Promise<HistorialItem[]>;
  obtenerDetalle: (idTest: number, token?: string) => Promise<TestDetalleResponse>;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'Evaluador',
  token,
  nombrePaciente,
  edadPaciente,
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
      console.error('Error al cargar historial Díaz-Veiga:', err);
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
      const detalle = await obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
      setDetallesMap((prev) => ({ ...prev, [idTest]: detalle }));
    } catch (err: any) {
      toast.error(err.message || 'No se pudo obtener el detalle de la evaluación');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap sm:flex-nowrap">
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
              className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all shadow-xs active:scale-[0.98] shrink-0"
              title={
                origen === 'test' || origen === 'modal'
                  ? 'Regresar a la evaluación en curso'
                  : 'Regresar a la selección de instrumentos (Menú principal)'
              }
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#E5D5C0]" aria-hidden="true" />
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

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#E5D5C0] shrink-0" aria-hidden="true" />
              <span className="text-[#E5D5C0]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente || '—'}</span>
              {nombrePaciente && (
                <span className="text-[#E5D5C0] font-semibold border-l border-[#7B5235] pl-1.5 ml-0.5 hidden sm:inline truncate max-w-[160px] md:max-w-[220px] lg:max-w-[300px]">
                  {nombrePaciente} {edadPaciente ? `(${edadPaciente} a)` : ''}
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#E5D5C0]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#6D411F] block mb-0.5">
              Registro Longitudinal · Área de Entorno (INGER · Anexo 24)
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              Historial de Inventario Díaz-Veiga
            </h1>
            <p className="text-xs sm:text-sm text-[#5C4331] mt-0.5">
              Registro histórico de redes sociales y apoyo recibidas por el paciente{' '}
              <span className="font-bold text-[#2B1D14]">{idPaciente || '—'}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={cargarHistorial}
              disabled={cargando}
              className="tap-target px-3 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#8D5B36] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-xs disabled:opacity-50"
              title="Actualizar historial"
            >
              <RotateCw className={`w-4 h-4 text-[#6D411F] ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-4 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-md"
              title="Iniciar una nueva evaluación clínica"
            >
              <PlusCircle className="w-4 h-4 text-[#E5D5C0]" aria-hidden="true" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 pb-20">
        {!cargando && !error && historial.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#C4B5A0] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#6D411F] uppercase tracking-wider block">
                Total Evaluaciones
              </span>
              <p className="text-3xl font-extrabold text-[#2B1D14] mt-1 tabular-nums">
                {historial.length}
              </p>
              <span className="text-xs text-[#5C4331] mt-0.5 block">
                Registros en el expediente
              </span>
            </div>

            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#C4B5A0] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#6D411F] uppercase tracking-wider block">
                Última Valoración
              </span>
              <div className="flex items-center gap-2 mt-1.5">
                <Calendar className="w-4 h-4 text-[#6D411F] shrink-0" aria-hidden="true" />
                <p className="text-base sm:text-lg font-bold text-[#2B1D14]">
                  {historial[0]?.fechaCreacion || 'Sin registros'}
                </p>
              </div>
              <span className="text-xs text-[#5C4331] mt-0.5 block">
                Evaluación más reciente
              </span>
            </div>

            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#C4B5A0] p-4 shadow-sm">
              <span className="text-[11px] font-extrabold text-[#6D411F] uppercase tracking-wider block">
                Perfil Reciente
              </span>
              <div className="mt-1">
                {(() => {
                  const estilo = obtenerEstiloDiazVeiga(historial[0].puntuacionTotal);
                  const IconoBadge = estilo.icon;
                  return (
                    <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border ${estilo.containerCls}`}>
                      <IconoBadge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{estilo.badgeTexto}</span>
                    </span>
                  );
                })()}
              </div>
              <span className="text-xs text-[#5C4331] mt-1 block">
                Inventario descriptivo Anexo 24
              </span>
            </div>
            </div>

            <EvolucionChart
              puntos={historial.map((h) => ({
                idTest: h.idTest,
                numeroEvaluacion: h.numeroEvaluacion,
                folio: h.folio,
                fechaCreacion: h.fechaCreacion,
                puntuacionTotal: h.puntuacionTotal,
                categoriaKey: h.nivelRecursos,
                categoriaTexto: obtenerEstiloDiazVeiga(h.puntuacionTotal).badgeTexto,
              }))}
              titulo="Evolución de Redes Sociales Activas (Díaz-Veiga)"
              minPuntos={0}
              maxPuntos={4}
              unidadPuntos="redes"
              mayorPuntajeEsMejor={true}
              franjas={FRANJAS_DIAZ_VEIGA}
              umbralesCorte={[1, 3]}
              onSelectTest={abrirDetalle}
            />
          </>
        )}

        {cargando ? (
          <div className="py-16 text-center text-[#5C4331] space-y-3" role="status" aria-live="polite">
            <div className="w-10 h-10 border-4 border-[#8D5B36] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold">Cargando historial del inventario Díaz-Veiga...</p>
          </div>
        ) : error ? (
          <div className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-2xl p-6 text-center text-[#991B1B] max-w-lg mx-auto space-y-3" role="alert">
            <AlertTriangle className="w-8 h-8 text-[#DC2626] mx-auto" aria-hidden="true" />
            <h2 className="font-bold text-base">Error al consultar el historial</h2>
            <p className="text-xs text-[#7F1D1D]">{error}</p>
            <button
              type="button"
              onClick={cargarHistorial}
              className="tap-target px-4 py-2 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : historial.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-[#C4B5A0] p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 bg-[#EDE6DC] rounded-2xl flex items-center justify-center mx-auto text-[#6D411F]">
              <History className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-bold text-base text-[#2B1D14]">Sin evaluaciones registradas</h2>
              <p className="text-xs text-[#5C4331] mt-1">
                El paciente <span className="font-semibold">{idPaciente || '—'}</span> aún no cuenta con registros del Inventario Díaz-Veiga.
              </p>
            </div>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-5 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Iniciar Primera Evaluación</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#5C4331] px-1 font-semibold">
              <span className="uppercase tracking-wider font-extrabold text-[#6D411F]">
                Registros Históricos ({historial.length})
              </span>
              <span>Ordenado por fecha más reciente</span>
            </div>

            {historial.map((item) => {
              const estilo = obtenerEstiloDiazVeiga(item.puntuacionTotal);
              const IconoBadge = estilo.icon;

              return (
                <button
                  key={item.idTest}
                  type="button"
                  onClick={() => abrirDetalle(item.idTest)}
                  className="w-full text-left bg-[#FAF7F2] rounded-xl border-2 border-[#C4B5A0] p-4 sm:p-5 shadow-sm hover:border-[#8D5B36] hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 flex flex-col items-center justify-center bg-white rounded-xl border border-[#C4B5A0] text-[#6D411F] shrink-0 group-hover:border-[#8D5B36] group-hover:bg-[#F3ECE1] transition-colors shadow-2xs">
                      <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#5C4331] leading-none">TEST</span>
                      <span className="text-base sm:text-lg font-black text-[#2B1D14] leading-tight tabular-nums mt-0.5">
                        {item.numeroEvaluacion ?? item.idTest}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.folio && (
                          <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2 py-0.5 rounded border border-[#B39E84]">
                            Folio: {item.folio}
                          </span>
                        )}
                        <span className="text-xs text-[#5C4331] flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-[#6D411F]" aria-hidden="true" />
                          <span>{item.fechaCreacion}</span>
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-extrabold text-[#2B1D14] mt-1">
                        Redes activas reportadas: {item.puntuacionTotal} / 4
                      </p>
                      <p className="text-xs text-[#5C4331] mt-0.5">
                        {item.interpretacion}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#DDD0BF]">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-md border ${estilo.containerCls}`}>
                      <IconoBadge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{estilo.badgeTexto}</span>
                    </span>

                    <div className="p-1.5 rounded-lg bg-white border border-[#C4B5A0] text-[#6D411F] group-hover:bg-[#3C2415] group-hover:text-white transition-colors" aria-hidden="true">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-hist-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#C4B5A0] overflow-hidden my-auto">
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2]">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${obtenerEstiloDiazVeiga(testSeleccionado.puntuacionTotal).containerCls}`}>
                  <History className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 id="modal-hist-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    Evaluación Histórica #{testSeleccionado.numeroEvaluacion}
                  </h3>
                  <p className="text-xs text-[#5C4331]">
                    Folio: {testSeleccionado.folio} · Fecha: {testSeleccionado.fechaCreacion}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                aria-label="Cerrar detalle histórico"
                className="tap-target p-2 text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              <div className={`p-4 rounded-xl border-2 ${obtenerEstiloDiazVeiga(testSeleccionado.puntuacionTotal).cardBg}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6D411F]">
                      Redes Sociales Activas
                    </span>
                    <div className="text-3xl font-extrabold text-[#2B1D14] mt-0.5 tabular-nums">
                      {testSeleccionado.puntuacionTotal} / 4
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-lg text-xs font-extrabold border ${obtenerEstiloDiazVeiga(testSeleccionado.puntuacionTotal).containerCls}`}>
                    {obtenerEstiloDiazVeiga(testSeleccionado.puntuacionTotal).badgeTexto}
                  </span>
                </div>
                <PerfilDescriptivoCard
                  descripcionOriginal={testSeleccionado.descripcion}
                  clasificacionPorItem={testSeleccionado.resultado?.clasificacionPorItem}
                />
              </div>

              {testSeleccionado.resultado?.clasificacionPorItem && (
                <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6D411F] block mb-2">
                    Perfil Descriptivo de Respuestas
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {Object.entries(testSeleccionado.resultado.clasificacionPorItem).map(([key, etiqueta]) => (
                      <div key={key} className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                        <span className="font-bold text-[#2B1D14] block">
                          {nombresPreguntas[key] || key}
                        </span>
                        <span className="text-[#5C4331] text-[11px] font-medium">
                          {etiqueta}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {testSeleccionado.observaciones && (
                <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#C4B5A0] text-xs text-[#5C4331]">
                  <span className="font-bold text-[#2B1D14] block mb-1">Observaciones clínicas:</span>
                  <p className="italic">{testSeleccionado.observaciones}</p>
                </div>
              )}

              <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#C4B5A0] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Paciente</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idPaciente}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Evaluador</span>
                  <span className="font-bold text-[#2B1D14]">{testSeleccionado.idGeriatra}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Evaluación</span>
                  <span className="font-bold text-[#2B1D14]">Test #{testSeleccionado.numeroEvaluacion}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Folio</span>
                  <span className="font-mono font-bold text-[#2B1D14]">{testSeleccionado.folio}</span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#DDD3C4] bg-[#FAF7F2] flex justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3 py-1.5 rounded-lg border-2 border-[#C4B5A0] bg-white text-xs font-bold flex items-center gap-1.5 text-[#2B1D14]"
              >
                <Printer className="w-4 h-4 text-[#6D411F]" aria-hidden="true" />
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

