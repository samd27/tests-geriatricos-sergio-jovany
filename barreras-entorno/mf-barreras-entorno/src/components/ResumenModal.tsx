import React, { useEffect, useRef } from 'react';
import { X, AlertTriangle, Home, Bus, Footprints, Activity, Users, ShieldAlert } from 'lucide-react';
import { PreviewResponse } from '../types/barreras.types';

interface Props {
  datos: PreviewResponse;
  onCerrar: () => void;
}

export const ResumenModal: React.FC<Props> = ({ datos, onCerrar }) => {
  const { resultado, interpretacion, descripcion } = datos;
  const modalRef = useRef<HTMLDivElement>(null);

  // Manejo de tecla Escape, trampa de foco y bloqueo de scroll
  useEffect(() => {
    const elementoPrevio = document.activeElement as HTMLElement | null;
    const overflowOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Foco inicial en el primer elemento interactivo del modal
    const elementosFocalizables = modalRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn"
    >
      <div
        ref={modalRef}
        className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border-2 border-[#D5C9B8]"
      >
        <div className="p-5 border-b-2 border-[#DDD0BF] flex items-center justify-between sticky top-0 bg-[#FAF7F2] z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#EFE7DB] text-[#7B4D29] border border-[#CBBCA7] rounded-lg">
              <AlertTriangle className="w-5 h-5 text-[#8D5B36]" />
            </div>
            <div>
              <h3 id="modal-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14]">
                Resultado Clínico Preliminar
              </h3>
              <p className="text-xs text-[#5C4331]">Interpretación basada en el estándar EC0964 (INGER)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar ventana modal"
            className="tap-target p-2 text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EFE8DC] rounded-lg cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Tarjeta de Diagnóstico Principal */}
          <div className="p-4 bg-[#EDE6DC] border-2 border-[#C9BBA7] rounded-xl">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#691C32] mb-1">
              {interpretacion}
            </h4>
            <p id="modal-descripcion" className="text-sm text-[#2B1D14] leading-relaxed font-medium">
              {descripcion}
            </p>
          </div>

          {/* Grilla de Dimensiones Evaluadas */}
          <div>
            <h4 className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider mb-3">
              Desglose por Dimensión de Accesibilidad
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Movilidad en Domicilio</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasMovilidadDomicilio ? 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasMovilidadDomicilio ? 'Barreras' : 'Sin barreras'}
                </span>
              </div>

              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <Footprints className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Movilidad Exterior</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasMovilidadExterior ? 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasMovilidadExterior ? 'Barreras' : 'Sin barreras'}
                </span>
              </div>

              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <Bus className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Transporte Público</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasMovilidadTransporte ? 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasMovilidadTransporte ? 'Barreras' : 'Sin barreras'}
                </span>
              </div>

              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Actividad Física</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasActividadFisica === 'PRESENCIA' ? 'bg-barrier-warning-bg text-barrier-warning-text border-barrier-warning-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasActividadFisica}
                </span>
              </div>

              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Dispositivos Auxiliares</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasDispositivosAuxiliares === 'PRESENCIA' ? 'bg-barrier-danger-bg text-barrier-danger-text border-barrier-danger-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasDispositivosAuxiliares}
                </span>
              </div>

              <div className="p-3 bg-white rounded-lg border-2 border-[#DDD0BF] flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#7B4D29]" />
                  <span className="text-xs font-bold text-[#2B1D14]">Participación Social</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${resultado.barrerasParticipacionSocial === 'PRESENCIA' ? 'bg-barrier-warning-bg text-barrier-warning-text border-barrier-warning-border' : 'bg-barrier-safe-bg text-barrier-safe-text border-barrier-safe-border'}`}>
                  {resultado.barrerasParticipacionSocial}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-[#EDE6DC] border-t-2 border-[#DDD0BF] flex justify-end">
          <button
            type="button"
            onClick={onCerrar}
            className="tap-target px-6 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-lg text-sm transition-all active:scale-[0.98] cursor-pointer shadow-md"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
