import React from 'react';
import { PreviewResponse } from '../types/gds15.types';
import { CheckCircle2, AlertTriangle, X, Printer, History } from 'lucide-react';

interface ResumenModalProps {
  analisis: PreviewResponse;
  idPaciente: string;
  idGeriatra: string;
  idTest?: number;
  onClose?: () => void;
  onCerrar?: () => void;
  onVerHistorial?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  idPaciente,
  idGeriatra,
  idTest,
  onClose,
  onCerrar,
  onVerHistorial,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;
  const esNormal = resultado.categoriaDepresion === 'NORMAL';

  const handleCerrar = () => {
    if (onClose) onClose();
    if (onCerrar) onCerrar();
  };

  const estilo = esNormal
    ? {
        icon: CheckCircle2,
        containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        iconCls: 'text-[#16A34A]',
        cardBg: 'bg-[#F0FDF4]/70 border-[#BBF7D0]',
        labelColor: 'text-[#166534]',
      }
    : {
        icon: AlertTriangle,
        containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        iconCls: 'text-[#DC2626]',
        cardBg: 'bg-[#FEF2F2]/70 border-[#FECACA]',
        labelColor: 'text-[#991B1B]',
      };

  const IconoAlerta = estilo.icon;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleCerrar();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      onClick={handleBackdropClick}
    >
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
        {/* Cabecera Contextual Suave */}
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${estilo.containerCls}`}
            >
              <IconoAlerta className={`w-5 h-5 ${estilo.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="modal-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                Resultado Clínico de Evaluación Afectiva
              </h3>
              <p className="text-xs text-[#6A5648] leading-normal break-words">
                Escala Geriátrica de Depresión (GDS-15) · INGER
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCerrar}
            className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-xl transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo del Modal */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Tarjeta de Puntaje */}
          <div className={`p-5 rounded-2xl border-2 ${estilo.cardBg} transition-all`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className={`text-xs font-black uppercase tracking-wider block ${estilo.labelColor}`}>
                  {esNormal ? 'Estado Afectivo Normal' : 'Sospecha de Síntomas Depresivos'}
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl sm:text-4xl font-black text-[#2B1D14] tabular-nums">
                    {resultado.puntuacionTotal}
                  </span>
                  <span className="text-sm font-bold text-[#5C4331]">
                    / 15 puntos
                  </span>
                </div>
              </div>

              {idTest && (
                <div className="text-left sm:text-right bg-white/70 border border-[#DDD0BF] px-3 py-1.5 rounded-lg">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29] block">
                    Folio de Evaluación
                  </span>
                  <span className="text-xs font-mono font-bold text-[#2B1D14]">
                    #{idTest}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-[#DDD0BF]/60 text-xs sm:text-sm font-semibold text-[#2B1D14]">
              {interpretacion}
            </div>
          </div>

          {/* Ficha Contextual del Paciente */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-white rounded-xl border border-[#DDD0BF] text-xs">
            <div>
              <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Paciente</span>
              <span className="font-extrabold text-[#2B1D14]">{idPaciente || 'P-001'}</span>
            </div>
            <div>
              <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Evaluador</span>
              <span className="font-extrabold text-[#2B1D14]">{idGeriatra || 'G-010'}</span>
            </div>
            <div>
              <span className="text-[#7B4D29] font-bold block text-[11px] uppercase tracking-wider">Fecha</span>
              <span className="font-extrabold text-[#2B1D14]">{new Date().toISOString().split('T')[0]}</span>
            </div>
          </div>

          {/* Descripción y Recomendaciones Clínicas */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#DDD0BF] space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
              Recomendaciones y Criterio Clínico INGER
            </h4>
            <p className="text-xs sm:text-sm text-[#2B1D14] leading-relaxed">
              {descripcion}
            </p>
          </div>
        </div>

        {/* Acciones del Pie */}
        <div className="p-4 bg-[#EDE6DC] border-t border-[#DDD3C4] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-xs font-bold text-[#3C2415] transition-colors cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2.5 ml-auto">
            {onVerHistorial && (
              <button
                type="button"
                onClick={() => {
                  handleCerrar();
                  onVerHistorial();
                }}
                className="tap-target inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-xs"
              >
                <History className="w-4 h-4 text-[#7B4D29]" aria-hidden="true" />
                <span>Ver en Historial</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCerrar}
              className="tap-target inline-flex items-center justify-center px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-xl text-xs sm:text-sm leading-none transition-all active:scale-[0.98] cursor-pointer shadow-sm"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
