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
  onCerrar: () => void;
  onVerHistorial?: () => void;
}

const ELEMENTOS_FOCALIZABLES_SELECTOR = 
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ResumenModal: React.FC<Props> = React.memo(({ datos, respuestas, idTest, onCerrar, onVerHistorial }) => {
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
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Tarjeta de Resumen / Diagnóstico */}
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${alertaClinica.containerCls}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  {interpretacion || alertaClinica.etiquetaDiagnostico}
                </span>
                <div className="text-2xl sm:text-3xl font-black text-gob-text mt-1 tabular-nums">
                  {totalBarreras} <span className="text-sm sm:text-base font-semibold text-gob-textMuted">/ 6 dimensiones con barreras</span>
                </div>
              </div>

              {idTest && (
                <div className="text-left sm:text-right shrink-0">
                  <span className="font-mono text-xs sm:text-sm font-bold bg-[#EDE6DC] text-[#3C2415] px-3 py-1.5 rounded-lg border border-[#C9BBA7] inline-block shadow-2xs">
                    Test #{idTest}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Grilla de Dimensiones Evaluadas */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-gob-cardBorder">
              <div>
                <h4 className="text-sm font-bold text-gob-text uppercase tracking-wider leading-none">
                  Desglose por Dimensión
                </h4>
                <p className="text-xs text-gob-textMuted mt-1">
                  6 áreas clínicas evaluadas según el estándar EC0964
                </p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border shadow-xs leading-none shrink-0 ${alertaClinica.countPillCls}`}>
                {totalBarreras} {totalBarreras === 1 ? 'área con barreras' : 'áreas con barreras'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dimensiones.map((dim) => {
                const Icono = dim.icono;
                const conteo = getConteoBarrerasArea(dim.catalogoId);
                const tieneBarreras = conteo ? conteo.barreras > 0 : dim.tieneBarrera;

                return (
                  <div
                    key={dim.id}
                    className="p-3 bg-gob-btnSecBg rounded-xl border border-gob-cardBorder flex items-center justify-between shadow-[0_1px_3px_rgba(43,29,20,0.03)] transition-all hover:border-gob-cardBorderHover hover:shadow-sm gap-2.5 min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`p-1.5 rounded-lg shrink-0 border ${
                          tieneBarreras
                            ? 'bg-barrier-danger-bg text-barrier-danger-icon border-barrier-danger-border/60'
                            : 'bg-gob-canvas text-gob-textBronce border-gob-cardBorder/60'
                        }`}
                      >
                        <Icono className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <span
                        className="text-xs sm:text-sm font-semibold text-gob-text leading-snug break-words line-clamp-2"
                        title={dim.titulo}
                      >
                        {dim.titulo}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 leading-none ${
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
            <div className="p-3.5 bg-gob-btnSecBg border border-gob-cardBorder rounded-xl space-y-1 shadow-[0_1px_3px_rgba(43,29,20,0.03)] break-words">
              <div className="flex items-center gap-1.5 text-gob-textBronce mb-1">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider leading-none">
                  Otras Barreras Reportadas
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gob-text leading-relaxed text-pretty break-words">
                {resultado.otrasBarreras}
              </p>
            </div>
          )}
        </div>

        {/* Acciones de Cierre y Navegación */}
        <div
          className="p-4 bg-gob-banner border-t border-gob-cardBorder flex flex-wrap items-center justify-between gap-3"
          style={{ paddingBottom: 'max(1rem, calc(1rem + env(safe-area-inset-bottom, 0px)))' }}
        >
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-[#DDD0BF] text-xs font-bold text-[#3C2415] hover:bg-[#FAF7F2] transition-colors cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2.5 ml-auto">
            {onVerHistorial && (
              <button
                type="button"
                onClick={() => {
                  onCerrar();
                  onVerHistorial();
                }}
                className="tap-target inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gob-btnSecBg hover:bg-gob-chipBg border border-gob-btnSecBorder text-gob-text font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
              >
                <History className="w-4 h-4 text-gob-textBronce" aria-hidden="true" />
                <span>Ver en Historial</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCerrar}
              className="tap-target inline-flex items-center justify-center px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

ResumenModal.displayName = 'ResumenModal';
