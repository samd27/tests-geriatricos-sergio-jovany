import React from 'react';
import { PreviewResponse } from '../types/braden.types';
import { CheckCircle2, AlertTriangle, AlertCircle, ShieldAlert, X, Printer, History } from 'lucide-react';

interface ResumenModalProps {
  analisis: PreviewResponse;
  idOperacion?: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  onCerrar: () => void;
  onVerHistorial?: () => void;
  onNueva?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  idTest,
  folio,
  numeroEvaluacion,
  idPaciente,
  idGeriatra,
  onCerrar,
  onVerHistorial,
  onNueva,
}) => {
  const { resultado } = analisis;

  const getEstiloRiesgo = () => {
    switch (resultado.nivelRiesgo) {
      case 'ALTO_RIESGO':
        return {
          icon: AlertCircle,
          containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
          iconCls: 'text-[#DC2626]',
          cardBg: 'bg-[#FEF2F2]/70 border-[#FECACA]',
          labelColor: 'text-[#991B1B]',
          badgeTexto: 'Alto Riesgo de UPP (≤ 12 pts)',
        };
      case 'RIESGO_MEDIO':
        return {
          icon: AlertTriangle,
          containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
          iconCls: 'text-[#D97706]',
          cardBg: 'bg-[#FFFBEB]/70 border-[#FDE68A]',
          labelColor: 'text-[#92400E]',
          badgeTexto: 'Riesgo Medio de UPP (13-14 pts)',
        };
      case 'RIESGO_BAJO':
        return {
          icon: ShieldAlert,
          containerCls: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
          iconCls: 'text-[#2563EB]',
          cardBg: 'bg-[#EFF6FF]/70 border-[#BFDBFE]',
          labelColor: 'text-[#1E40AF]',
          badgeTexto: 'Riesgo Bajo de UPP',
        };
      case 'SIN_RIESGO':
      default:
        return {
          icon: CheckCircle2,
          containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
          iconCls: 'text-[#16A34A]',
          cardBg: 'bg-[#F0FDF4]/70 border-[#BBF7D0]',
          labelColor: 'text-[#166534]',
          badgeTexto: 'Sin Riesgo Evidente de UPP',
        };
    }
  };

  const estilo = getEstiloRiesgo();
  const IconoAlerta = estilo.icon;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onCerrar();
    }
  };

  const nombresCriterios: Record<string, string> = {
    PERCEPCION_SENSORIAL: '1. Percepción Sensorial',
    EXPOSICION_HUMEDAD: '2. Exposición a la Humedad',
    ACTIVIDAD: '3. Actividad Física',
    MOVILIDAD: '4. Movilidad',
    NUTRICION: '5. Nutrición',
    ROCE_PELIGRO_LESIONES: '6. Roce y Peligro de Lesiones',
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
        {/* Cabecera Contextual Dinámica */}
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${estilo.containerCls}`}
            >
              <IconoAlerta className={`w-5 h-5 ${estilo.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="modal-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                Resultado Clínico de Escala de Braden
              </h3>
              <p className="text-xs text-[#6A5648] leading-normal break-words">
                Valoración del Riesgo de Úlceras por Presión · INGER (Anexo 17)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar ventana modal"
            className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido con Scroll */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Tarjeta Principal de Puntaje */}
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${estilo.cardBg} shadow-sm`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29]">
                  Puntaje Total Obtenido
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                    {resultado.puntuacionTotal}
                  </span>
                  <span className="text-sm font-semibold text-[#5C4331]">/ 23 puntos</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border shadow-2xs ${estilo.containerCls}`}>
                  {estilo.badgeTexto}
                </span>
              </div>
            </div>
          </div>

          {/* Desglose por Criterios */}
          {resultado.puntajesPorCriterio && (
            <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-2.5">
                Puntajes Desglosados por Criterio
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(resultado.puntajesPorCriterio).map(([key, val]) => {
                  const riesgo = resultado.riesgoPorCriterio?.[key] === 'CON_RIESGO';
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF] text-xs"
                    >
                      <span className="font-semibold text-[#2B1D14] truncate pr-2">
                        {nombresCriterios[key] || key}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Badge de riesgo en tono café */}
                        <span
                          className="text-[10px] font-extrabold px-1.5 py-0.5 rounded border bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]"
                        >
                          {riesgo ? 'Con riesgo' : 'Sin riesgo'}
                        </span>
                        <span className="font-extrabold text-[#7B4D29] bg-[#EFE8DC] px-1.5 py-0.5 rounded border border-[#CBBCA7]">
                          {val} pt{val !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Observaciones generales si existen */}
          {resultado.observaciones && (
            <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF] text-xs text-[#5C4331]">
              <span className="font-bold text-[#2B1D14] block mb-1">Observaciones registradas en consulta:</span>
              <p className="italic">{resultado.observaciones}</p>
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
              <span className="font-mono font-bold text-[#2B1D14]">{folio || (idTest ? `BRAD-${String(idTest).padStart(4, '0')}` : 'Asignando...')}</span>
            </div>
          </div>
        </div>

        {/* Pie de Acciones */}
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
};
