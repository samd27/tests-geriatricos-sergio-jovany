import React from 'react';
import { PreviewResponse } from '../types/mna.types';
import { CheckCircle2, AlertTriangle, AlertCircle, X, Printer, History } from 'lucide-react';

interface ResumenModalProps {
  analisis: PreviewResponse;
  idPaciente: string;
  idGeriatra: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  onClose: () => void;
  onVerHistorial?: () => void;
  onNuevaEvaluacion?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  idPaciente,
  idGeriatra,
  idTest,
  folio,
  numeroEvaluacion,
  onClose,
  onVerHistorial,
}) => {
  const { resultado, interpretacion } = analisis;

  const getEstiloCategoria = () => {
    switch (resultado.categoriaNutricional) {
      case 'NORMAL':
        return {
          icon: CheckCircle2,
          containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
          iconCls: 'text-[#16A34A]',
          cardBg: 'bg-[#F0FDF4]/60 border-[#BBF7D0]',
          labelColor: 'text-[#166534]',
          badgeTexto: 'Estado Nutricional Normal (12-14 pts)',
        };
      case 'RIESGO_DESNUTRICION':
        return {
          icon: AlertTriangle,
          containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
          iconCls: 'text-[#D97706]',
          cardBg: 'bg-[#FFFBEB]/60 border-[#FDE68A]',
          labelColor: 'text-[#92400E]',
          badgeTexto: 'Riesgo de Desnutrición (8-11 pts)',
        };
      case 'DESNUTRICION':
      default:
        return {
          icon: AlertCircle,
          containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
          iconCls: 'text-[#DC2626]',
          cardBg: 'bg-[#FEF2F2]/60 border-[#FECACA]',
          labelColor: 'text-[#991B1B]',
          badgeTexto: 'Desnutrición (0-7 pts)',
        };
    }
  };

  const estilo = getEstiloCategoria();
  const IconoAlerta = estilo.icon;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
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
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
        {/* Cabecera Contextual Dinámica (estilo Barreras del Entorno) */}
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${estilo.containerCls}`}
            >
              <IconoAlerta className={`w-5 h-5 ${estilo.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="modal-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                Resultado Clínico de Evaluación Nutricional
              </h3>
              <p className="text-xs text-[#6A5648] leading-normal break-words">
                Mini Nutritional Assessment (MNA®-SF) · INGER
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana modal"
            className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido con Scroll */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* Tarjeta Principal de Puntaje */}
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${estilo.cardBg} shadow-sm`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                  Puntaje Total Obtenido
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                    {resultado.puntuacionTotal}
                  </span>
                  <span className="text-sm font-semibold text-[#5C4331]">/ 14 puntos</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border shadow-2xs ${estilo.containerCls}`}>
                  {estilo.badgeTexto}
                </span>
              </div>
            </div>

            {interpretacion && (
              <div className="mt-3 pt-3 border-t border-[#DDD0BF]/60 text-xs sm:text-sm font-semibold text-[#2B1D14]">
                {interpretacion}
              </div>
            )}
          </div>

          {/* Desglose clínico de los 6 apartados */}
          <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] mb-2.5">
              Desglose de Ítems Evaluados
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">A. Apetito / Ingesta</span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeA} / 2 pts</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">B. Pérdida de Peso</span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeB} / 3 pts</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">C. Movilidad</span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeC} / 2 pts</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">D. Estrés / Enf. Aguda</span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeD} / 2 pts</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">E. Neuropsicológico</span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeE} / 2 pts</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF]">
                <span className="text-[#5C4331] font-semibold block">
                  {resultado.tipoF === 'F1_IMC' ? 'F1. Antropometría (IMC)' : 'F2. Pantorrilla'}
                </span>
                <strong className="text-sm text-[#2B1D14] font-extrabold">{resultado.puntajeF} / 3 pts</strong>
                {resultado.imc && (
                  <span className="block text-[11px] font-bold text-[#7B4D29] mt-0.5">
                    ({resultado.imc} kg/m²)
                  </span>
                )}
                {resultado.circunferenciaPantorrillaCm && (
                  <span className="block text-[11px] font-bold text-[#7B4D29] mt-0.5">
                    ({resultado.circunferenciaPantorrillaCm} cm)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Metadatos Clínicos */}
          <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Paciente</span>
              <span className="font-bold text-[#2B1D14]">{idPaciente || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluador</span>
              <span className="font-bold text-[#2B1D14]">{idGeriatra || 'Evaluador'}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Evaluación</span>
              <span className="font-bold text-[#2B1D14]">Test #{numeroEvaluacion ?? idTest}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#8C7A6B] block">Folio Clínico</span>
              <span className="font-mono font-bold text-[#2B1D14]">{folio || (idTest ? `MNA-${String(idTest).padStart(4, '0')}` : 'Asignando...')}</span>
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
              onClick={onClose}
              className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md"
            >
              <span>Aceptar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
