import React from 'react';
import { RotateCcw, Send, Loader2, CheckCircle2 } from 'lucide-react';

export interface BottomActionBarProps {
  itemsRespondidos: number;
  totalCriterios: number;
  puntuacionTotal: number;
  maxPuntos: number;
  unidadPuntaje?: string;
  nombreItem?: string; // ej. "criterios", "reactivos", "preguntas"
  todasRespondidas: boolean;
  enviando: boolean;
  idTestGuardado?: number | null;
  badgeClasificacion?: {
    texto: string;
    cls: string;
  };
  onReiniciar: () => void;
  onGuardar: () => void;
  textoBotonGuardar?: string;
  labelProgreso?: string;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  itemsRespondidos,
  totalCriterios,
  puntuacionTotal,
  maxPuntos,
  unidadPuntaje = 'pts',
  nombreItem = 'criterios',
  todasRespondidas,
  enviando,
  idTestGuardado,
  badgeClasificacion,
  onReiniciar,
  onGuardar,
  textoBotonGuardar = 'Guardar Evaluación',
  labelProgreso = 'Progreso de la evaluación',
}) => {
  const porcentaje = totalCriterios > 0 ? Math.round((itemsRespondidos / totalCriterios) * 100) : 0;
  const pendientes = totalCriterios - itemsRespondidos;

  return (
    <aside
      className="fixed bottom-0 inset-x-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t-2 border-[#B38E5D] shadow-[0_-8px_24px_rgba(43,29,20,0.12)] z-30 transition-all"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {/* 1. Barra de progreso integrada en el borde superior */}
      <div
        className="w-full bg-[#DDD0BF] h-2 overflow-hidden"
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={labelProgreso}
      >
        <div
          className={`h-full transition-all duration-300 ease-out ${
            todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
          }`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
        {/* 2. Indicadores de avance clínico y puntaje único */}
        <div className="flex items-center gap-4 min-w-0">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
              Avance de Evaluación
            </span>
            <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap mt-0.5">
              <span>
                {itemsRespondidos} de {totalCriterios} {nombreItem}
              </span>
              <span className="text-[#8C7A6B]">·</span>
              <span className="text-xs font-semibold text-[#5C4331]">
                {todasRespondidas
                  ? 'Completo para guardar'
                  : `${pendientes} pendiente${pendientes > 1 ? 's' : ''}`}
              </span>
            </div>
          </div>

          {/* Puntaje acumulado en vivo (REGLA: Mostrar el puntaje una sola vez aquí, nunca duplicarlo en el texto de avance) */}
          <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">Puntaje</span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                  {puntuacionTotal}
                </span>
                <span className="text-xs font-semibold text-[#5C4331]">/ {maxPuntos} {unidadPuntaje}</span>
              </div>
            </div>
            {badgeClasificacion && (
              <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${badgeClasificacion.cls}`}>
                {badgeClasificacion.texto}
              </span>
            )}
          </div>
        </div>

        {/* 3. Botones de acción institucional */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReiniciar}
            disabled={enviando}
            className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
            title="Restablecer respuestas"
          >
            <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
            <span className="hidden md:inline">Restablecer</span>
          </button>

          <button
            type="button"
            onClick={onGuardar}
            disabled={enviando || !todasRespondidas || Boolean(idTestGuardado)}
            className={`tap-target px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all active:scale-[0.98] shadow-md ${
              idTestGuardado
                ? 'bg-[#2E5339] text-[#E2F7E9] border border-[#1D3B26] cursor-not-allowed opacity-90 shadow-none'
                : todasRespondidas
                ? 'bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white ring-2 ring-[#B38E5D]/50 cursor-pointer'
                : 'bg-[#C4B5A0] text-[#5C4331] cursor-not-allowed opacity-75'
            }`}
            title={
              idTestGuardado
                ? 'Esta evaluación ya fue registrada en la base de datos'
                : todasRespondidas
                ? 'Guardar evaluación clínica'
                : `Responda los ${totalCriterios} ${nombreItem} para guardar`
            }
          >
            {enviando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Guardando...</span>
              </>
            ) : idTestGuardado ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
                <span>Evaluación Guardada</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{textoBotonGuardar}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};

