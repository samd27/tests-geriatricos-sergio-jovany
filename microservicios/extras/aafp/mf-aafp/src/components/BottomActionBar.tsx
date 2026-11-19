import React from 'react';
import { RotateCcw, Send, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { NivelRiesgoSocial } from '../types/aafp.types';

export interface BottomActionBarProps {
  itemsRespondidos: number;
  totalPreguntas: number;
  totalNecesidades: number;
  puntuacionHits: number;
  nivelRiesgo: NivelRiesgoSocial;
  todasRespondidas: boolean;
  enviando: boolean;
  idTestGuardado?: number | null;
  onReiniciar: () => void;
  onGuardar: () => void;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  itemsRespondidos,
  totalPreguntas,
  totalNecesidades,
  puntuacionHits,
  nivelRiesgo,
  todasRespondidas,
  enviando,
  idTestGuardado,
  onReiniciar,
  onGuardar,
}) => {
  const porcentaje = totalPreguntas > 0 ? Math.round((itemsRespondidos / totalPreguntas) * 100) : 0;
  const pendientes = Math.max(0, totalPreguntas - itemsRespondidos);

  const getBadgeSemaforo = () => {
    switch (nivelRiesgo) {
      case 'SIN_RIESGO':
        return {
          texto: 'Sin necesidades',
          cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        };
      case 'RIESGO_MODERADO':
        return {
          texto: 'Riesgo moderado',
          cls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
        };
      case 'ALTO_RIESGO':
      default:
        return {
          texto: 'Alto riesgo',
          cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
        };
    }
  };

  const badge = getBadgeSemaforo();

  return (
    <aside
      className="fixed bottom-0 inset-x-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t-2 border-[#B38E5D] shadow-[0_-8px_24px_rgba(43,29,20,0.12)] z-30 transition-all"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {/* Barra de progreso */}
      <div
        className="w-full bg-[#DDD0BF] h-2 overflow-hidden"
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progreso de evaluación AAFP"
      >
        <div
          className={`h-full transition-all duration-300 ease-out ${
            todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
          }`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
        {/* Avance y Métricas */}
        <div className="flex items-center gap-4 min-w-0">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6D411F] block">
              Avance AAFP
            </span>
            <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap mt-0.5">
              <span>
                {itemsRespondidos} de {totalPreguntas} reactivos
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-[#5C4331]">
                {todasRespondidas
                  ? 'Completo para guardar'
                  : `${pendientes} pendiente${pendientes > 1 ? 's' : ''}`}
              </span>
            </div>
          </div>

          {/* Métricas en vivo (Necesidades y HITS) */}
          <div className="hidden sm:flex items-center gap-3 pl-4 border-l-2 border-[#DDD0BF]">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D411F]">
                Necesidades
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                  {totalNecesidades}
                </span>
                <span className="text-xs font-semibold text-[#5C4331]">/ 9</span>
              </div>
            </div>

            <div className="flex flex-col pl-3 border-l border-[#DDD0BF]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D411F]">
                HITS
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                  {puntuacionHits}
                </span>
                <span className="text-xs font-semibold text-[#5C4331]">/ 20</span>
              </div>
            </div>

            <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ml-1 ${badge.cls}`}>
              {badge.texto}
            </span>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReiniciar}
            disabled={enviando}
            className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#C4B5A0] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
            title="Restablecer respuestas"
          >
            <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
            <span className="hidden sm:inline">Restablecer</span>
          </button>

          <button
            type="button"
            onClick={onGuardar}
            disabled={enviando || !todasRespondidas || Boolean(idTestGuardado)}
            className={`tap-target px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer ${
              idTestGuardado
                ? 'bg-[#16A34A] text-white border-2 border-[#16A34A] cursor-default'
                : todasRespondidas
                ? 'bg-[#3C2415] hover:bg-[#2B1D14] text-white border-2 border-[#3C2415] shadow-md ring-2 ring-[#B38E5D]'
                : 'bg-[#DDD0BF] text-[#7A6B5D] border-2 border-[#CBBCA7] cursor-not-allowed opacity-80'
            }`}
          >
            {enviando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Guardando...</span>
              </>
            ) : idTestGuardado ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Evaluación Guardada</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4 text-[#D8C3A8]" />
                <span>Guardar Evaluación</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
