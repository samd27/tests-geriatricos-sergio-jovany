import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Users,
  Info,
  X,
  Printer,
  History,
  LucideIcon,
} from 'lucide-react';
import { PreviewResponse } from '../types/diazVeiga.types';

export interface EstiloResumenModal {
  icon: LucideIcon;
  containerCls: string;
  iconCls: string;
  cardBg: string;
  badgeTexto: string;
}

export interface ResumenModalProps {
  analisis: PreviewResponse;
  tituloModal?: string;
  subtituloModal?: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  nombresPreguntas?: Record<string, string>;
  onCerrar: () => void;
  onVerHistorial?: () => void;
}

export const obtenerEstiloDiazVeiga = (redesActivas: number): EstiloResumenModal => {
  switch (redesActivas) {
    case 4:
    case 3:
      return {
        icon: CheckCircle2,
        containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC]',
        iconCls: 'text-[#166534]',
        cardBg: 'bg-[#F0FDF4]/80 border-[#86EFAC]',
        badgeTexto: `${redesActivas} redes sociales activas`,
      };
    case 2:
      return {
        icon: Users,
        containerCls: 'bg-[#F0FDFA] text-[#0F766E] border-[#5EEAD4]',
        iconCls: 'text-[#0F766E]',
        cardBg: 'bg-[#F0FDFA]/80 border-[#5EEAD4]',
        badgeTexto: '2 redes sociales activas',
      };
    case 1:
      return {
        icon: Info,
        containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
        iconCls: 'text-[#92400E]',
        cardBg: 'bg-[#FFFBEB]/80 border-[#FCD34D]',
        badgeTexto: '1 red social activa',
      };
    default:
      return {
        icon: Info,
        containerCls: 'bg-[#FAF5EF] text-[#5C4331] border-[#C4B5A0]',
        iconCls: 'text-[#6D411F]',
        cardBg: 'bg-[#FAF5EF] border-[#C4B5A0]',
        badgeTexto: 'Sin redes activas reportadas',
      };
  }
};

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  tituloModal = 'Resultado Inventario Díaz-Veiga',
  subtituloModal = 'Valoración Geriátrica Integral · Entorno (INGER · Anexo 24)',
  idTest,
  folio,
  numeroEvaluacion,
  idPaciente,
  idGeriatra,
  nombresPreguntas,
  onCerrar,
  onVerHistorial,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;
  const estilo = obtenerEstiloDiazVeiga(resultado.puntuacionTotal);
  const IconoEstado = estilo.icon;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCerrar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCerrar]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onCerrar();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo-dv"
      onClick={handleBackdropClick}
    >
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#C4B5A0] overflow-hidden my-auto">
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0 pr-1">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-center shadow-sm shrink-0 ${estilo.containerCls}`}
            >
              <IconoEstado className={`w-5 h-5 ${estilo.iconCls}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="modal-titulo-dv" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                {tituloModal}
              </h3>
              <p className="text-xs text-[#5C4331] leading-normal break-words">
                {subtituloModal}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar ventana modal"
            className="tap-target p-2 text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${estilo.cardBg} shadow-sm`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#6D411F]">
                  Redes Sociales Activas
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                    {resultado.puntuacionTotal}
                  </span>
                  <span className="text-sm font-semibold text-[#5C4331]">
                    / 4 redes próximas
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border shadow-2xs inline-flex items-center gap-1.5 ${estilo.containerCls}`}>
                  <IconoEstado className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{estilo.badgeTexto}</span>
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[#C4B5A0]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#6D411F] mb-1">
                {interpretacion}
              </h4>
              <p className="text-xs sm:text-sm text-[#3C2415] leading-relaxed">
                {descripcion}
              </p>
            </div>
          </div>

          {resultado.clasificacionPorItem && (
            <div className="bg-white p-4 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6D411F] block mb-2.5">
                Desglose Descriptivo por Reactivo (Anexo 24)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(resultado.clasificacionPorItem).map(([key, valorEtiqueta]) => {
                  const label = nombresPreguntas?.[key] || key;
                  const aplica = valorEtiqueta !== 'No aplica';
                  return (
                    <div
                      key={key}
                      className={`flex flex-col justify-between p-2.5 rounded-lg border text-xs gap-1 ${
                        aplica
                          ? 'bg-[#FAF7F2] border-[#C4B5A0]'
                          : 'bg-[#F5F1EB]/70 border-[#DDD0BF] opacity-85'
                      }`}
                    >
                      <span className="font-bold text-[#2B1D14] leading-snug">
                        {label}
                      </span>
                      <span className="text-[#5C4331] font-semibold text-[11px]">
                        {valorEtiqueta}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {resultado.observaciones && (
            <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#C4B5A0] text-xs text-[#5C4331]">
              <span className="font-bold text-[#2B1D14] block mb-1">Observaciones registradas en consulta:</span>
              <p className="italic">{resultado.observaciones}</p>
            </div>
          )}

          <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#C4B5A0] text-xs text-[#5C4331] grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Paciente</span>
              <span className="font-bold text-[#2B1D14]">{idPaciente}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Evaluador</span>
              <span className="font-bold text-[#2B1D14]">{idGeriatra}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Evaluación</span>
              <span className="font-bold text-[#2B1D14]">
                Test #{numeroEvaluacion ?? idTest ?? '1'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-[#5C4331] block">Folio Clínico</span>
              <span className="font-mono font-bold text-[#2B1D14]">
                {folio || (idTest ? `DV-${String(idTest).padStart(4, '0')}` : 'Asignando...')}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-[#DDD3C4] bg-[#FAF7F2] flex items-center justify-between flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target px-3.5 py-2 rounded-lg border-2 border-[#C4B5A0] bg-white hover:bg-[#F3ECE1] text-[#2B1D14] text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs active:scale-[0.98]"
          >
            <Printer className="w-4 h-4 text-[#6D411F]" aria-hidden="true" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#C4B5A0] text-[#3C2415] rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-xs"
              >
                <History className="w-4 h-4 text-[#6D411F]" aria-hidden="true" />
                <span>Ver en Historial</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-md"
            >
              <span>Aceptar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

