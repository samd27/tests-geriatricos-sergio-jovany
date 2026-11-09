import React, { useEffect, useRef, useMemo } from 'react';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Home, 
  Bus, 
  Footprints, 
  Activity, 
  Users, 
  ShieldAlert, 
  FileText,
  History,
  Printer
} from 'lucide-react';
import { PreviewResponse } from '../types/barreras.types';
import { CATALOGO_DIMENSIONES, esPreguntaConBarrera } from '../data/catalogoPreguntas';

interface Props {
  datos: PreviewResponse;
  respuestas?: Record<string, number>;
  idTest?: number | null;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente?: string;
  idGeriatra?: string;
  onCerrar: () => void;
  onVerHistorial?: () => void;
}

const ELEMENTOS_FOCALIZABLES_SELECTOR = 
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ResumenModal: React.FC<Props> = React.memo(({ datos, respuestas, idTest, folio, numeroEvaluacion, idPaciente = 'P-001', idGeriatra = 'G-010', onCerrar, onVerHistorial }) => {
  const { resultado, interpretacion, descripcion } = datos;
  const modalRef = useRef<HTMLDivElement>(null);

  // Normalización clínica y mapeo de dimensiones evaluadas (memoizado con tracking de propiedades primitivas)
  const dimensiones = useMemo(() => [
    {
      id: 'domicilio',
      catalogoId: 'domicilio',
      titulo: 'Movilidad en Domicilio',
      icono: Home,
      tieneBarrera: Boolean(resultado.barrerasMovilidadDomicilio),
    },
    {
      id: 'exterior',
      catalogoId: 'exterior',
      titulo: 'Movilidad Exterior',
      icono: Footprints,
      tieneBarrera: Boolean(resultado.barrerasMovilidadExterior),
    },
    {
      id: 'transporte',
      catalogoId: 'transporte',
      titulo: 'Transporte Público',
      icono: Bus,
      tieneBarrera: Boolean(resultado.barrerasMovilidadTransporte),
    },
    {
      id: 'actividad',
      catalogoId: 'actividad_fisica',
      titulo: 'Actividad Física',
      icono: Activity,
      tieneBarrera: resultado.barrerasActividadFisica === 'PRESENCIA',
    },
    {
      id: 'dispositivos',
      catalogoId: 'auxiliares',
      titulo: 'Dispositivos Auxiliares',
      icono: ShieldAlert,
      tieneBarrera: resultado.barrerasDispositivosAuxiliares === 'PRESENCIA',
    },
    {
      id: 'social',
      catalogoId: 'social',
      titulo: 'Participación Social',
      icono: Users,
      tieneBarrera: resultado.barrerasParticipacionSocial === 'PRESENCIA',
    },
  ], [
    resultado.barrerasMovilidadDomicilio,
    resultado.barrerasMovilidadExterior,
    resultado.barrerasMovilidadTransporte,
    resultado.barrerasActividadFisica,
    resultado.barrerasDispositivosAuxiliares,
    resultado.barrerasParticipacionSocial,
  ]);

  const getConteoBarrerasArea = (catalogoId: string) => {
    if (!respuestas) return null;
    const catDim = CATALOGO_DIMENSIONES.find((d) => d.id === catalogoId);
    if (!catDim) return null;
    const activas = catDim.preguntas.filter((p) => !p.condicion || p.condicion(respuestas));
    const total = activas.length;
    const barreras = activas.filter((p) => esPreguntaConBarrera(p.id, respuestas[p.id])).length;
    return { barreras, total };
  };

  const totalBarreras = useMemo(
    () => dimensiones.filter((d) => d.tieneBarrera).length,
    [dimensiones]
  );

  // Estrategia de color y severidad clínica unificada según paleta institucional y de barreras
  const alertaClinica = useMemo(() => {
    if (totalBarreras === 0) {
      return {
        tipo: 'safe' as const,
        containerCls: 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border',
        iconCls: 'text-barrier-safe-icon',
        Icon: CheckCircle2,
        etiquetaDiagnostico: 'Entorno Favorable',
        diagnosticoTagCls: 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border',
        countPillCls: 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border',
      };
    }
    if (totalBarreras <= 2) {
      return {
        tipo: 'warning' as const,
        containerCls: 'bg-barrier-warning-bg text-barrier-warning-text border-barrier-warning-border',
        iconCls: 'text-barrier-warning-icon',
        Icon: AlertTriangle,
        etiquetaDiagnostico: 'Diagnóstico del Entorno',
        diagnosticoTagCls: 'bg-gob-card/90 text-gob-guinda border-gob-cardBorder',
        countPillCls: 'bg-barrier-warning-bg text-barrier-warning-text border-barrier-warning-border',
      };
    }
    return {
      tipo: 'danger' as const,
      containerCls: 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border',
      iconCls: 'text-barrier-danger-icon',
      Icon: ShieldAlert,
      etiquetaDiagnostico: 'Diagnóstico del Entorno',
      diagnosticoTagCls: 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border',
      countPillCls: 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border',
    };
  }, [totalBarreras]);

  const IconoAlerta = alertaClinica.Icon;

  // Manejo de foco, tecla Escape y bloqueo de scroll
  useEffect(() => {
    const elementoPrevio = document.activeElement as HTMLElement | null;
    const overflowOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const elementosFocalizables = modalRef.current?.querySelectorAll<HTMLElement>(
      ELEMENTOS_FOCALIZABLES_SELECTOR
    );
    if (elementosFocalizables && elementosFocalizables.length > 0) {
      elementosFocalizables[0].focus();
    }

    const manejarKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCerrar();
        return;
      }

      if (e.key === 'Tab') {
        const nodos = modalRef.current?.querySelectorAll<HTMLElement>(
          ELEMENTOS_FOCALIZABLES_SELECTOR
        );
        if (!nodos || nodos.length === 0) return;

        const primerNodo = nodos[0];
        const ultimoNodo = nodos[nodos.length - 1];

        if (e.shiftKey && document.activeElement === primerNodo) {
          e.preventDefault();
          ultimoNodo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimoNodo) {
          e.preventDefault();
          primerNodo.focus();
        }
      }
    };

    window.addEventListener('keydown', manejarKeyDown);
    return () => {
      window.removeEventListener('keydown', manejarKeyDown);
      document.body.style.overflow = overflowOriginal;
      if (elementoPrevio && typeof elementoPrevio.focus === 'function') {
        elementoPrevio.focus();
      }
    };
  }, [onCerrar]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onCerrar();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      aria-describedby="modal-descripcion"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-gob-header/70 backdrop-blur-sm transition-opacity"
    >
      <div
        ref={modalRef}
        className="bg-gob-card rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-gob-cardBorder overflow-hidden"
      >
        {/* Cabecera Contextual Dinámica */}
        <div className="p-4 sm:p-5 border-b border-gob-cardBorder flex items-center justify-between gap-3 bg-gob-card sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${alertaClinica.containerCls}`}
            >
              <IconoAlerta className={`w-5 h-5 ${alertaClinica.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="modal-titulo" className="text-base sm:text-lg font-bold text-gob-text tracking-tight text-balance leading-snug break-words">
                Resultado Clínico Preliminar
              </h3>
              <p className="text-xs text-gob-textMuted leading-normal break-words">
                Interpretación basada en el estándar EC0964 (INGER)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar ventana modal"
            className="tap-target p-2 text-gob-textMuted hover:text-gob-text hover:bg-gob-chipBg rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido con Scroll Suave */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* Tarjeta de Resumen / Diagnóstico */}
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${alertaClinica.containerCls} shadow-sm`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block text-gob-textBronce">
                  {interpretacion || alertaClinica.etiquetaDiagnostico}
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-extrabold text-gob-text tabular-nums">
                    {totalBarreras}
                  </span>
                  <span className="text-sm font-semibold text-gob-textMuted">/ 6 dimensiones con barreras</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border shadow-2xs ${alertaClinica.containerCls}`}>
                  {totalBarreras === 0 ? 'Entorno Favorable (Sin Barreras)' : totalBarreras <= 2 ? 'Riesgo Moderado de Barreras' : 'Alto Riesgo por Barreras'}
                </span>
              </div>
            </div>
          </div>

          {/* Grilla de Dimensiones Evaluadas */}
          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-[#DDD0BF]">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                  Desglose por Dimensión
                </h4>
                <p className="text-xs text-[#6A5648] mt-0.5">
                  6 áreas clínicas evaluadas según el estándar EC0964
                </p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border shadow-xs leading-none shrink-0 ${alertaClinica.countPillCls}`}>
                {totalBarreras} {totalBarreras === 1 ? 'área con barreras' : 'áreas con barreras'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dimensiones.map((dim) => {
                const Icono = dim.icono;
                const conteo = getConteoBarrerasArea(dim.catalogoId);
                const tieneBarreras = conteo ? conteo.barreras > 0 : dim.tieneBarrera;

                return (
                  <div
                    key={dim.id}
                    className="p-2.5 bg-[#FAF7F2] rounded-lg border border-[#DDD0BF] flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div
                        className={`p-1.5 rounded-lg shrink-0 border ${
                          tieneBarreras
                            ? 'bg-barrier-danger-bg text-barrier-danger-icon border-barrier-danger-border/60'
                            : 'bg-white text-[#7B4D29] border-[#DDD0BF]'
                        }`}
                      >
                        <Icono className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <span
                        className="text-xs font-semibold text-[#2B1D14] truncate"
                        title={dim.titulo}
                      >
                        {dim.titulo}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-2 py-0.5 rounded-md border shrink-0 leading-none ${
                        tieneBarreras
                          ? 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border'
                          : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'
                      }`}
                    >
                      {conteo ? (
                        <span>{conteo.barreras}/{conteo.total} {conteo.barreras === 1 ? 'barrera' : 'barreras'}</span>
                      ) : (
                        <span>{dim.tieneBarrera ? 'Con barrera' : 'Sin barrera'}</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Observaciones adicionales si fueron registradas */}
          {resultado.otrasBarreras && resultado.otrasBarreras.trim().length > 0 && (
            <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331]">
              <span className="font-bold text-[#2B1D14] block mb-1">Otras Barreras Reportadas:</span>
              <p className="italic">{resultado.otrasBarreras}</p>
            </div>
          )}

          {/* Metadatos Clínicos */}
          <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Paciente</span>
              <span className="font-bold text-[#2B1D14]">{idPaciente}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluador</span>
              <span className="font-bold text-[#2B1D14]">{idGeriatra}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluación</span>
              <span className="font-bold text-[#2B1D14]">Test #{numeroEvaluacion ?? idTest}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Folio Clínico</span>
              <span className="font-mono font-bold text-[#2B1D14]">{folio || (idTest ? `BARR-${String(idTest).padStart(4, '0')}` : 'Asignando...')}</span>
            </div>
          </div>
        </div>

        {/* Acciones de Cierre y Navegación */}
        <div className="p-4 sm:p-5 border-t border-[#DDD3C4] bg-[#FAF7F2] flex items-center justify-between flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target px-3.5 py-2 rounded-lg border-2 border-[#DDD0BF] bg-white hover:bg-[#F3ECE1] text-[#2B1D14] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span>Ver en Historial</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCerrar}
              className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <span>Aceptar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

ResumenModal.displayName = 'ResumenModal';
