import React from 'react';
import { PreguntaConfig } from '../types/gds15.types';
import { Check, X, CheckCircle2 } from 'lucide-react';

interface PreguntaItemProps {
  pregunta: PreguntaConfig;
  valorSeleccionado?: number; // 1 = Sí, 0 = No
  onSelect: (valor: number) => void;
}

export const PreguntaItem: React.FC<PreguntaItemProps> = ({
  pregunta,
  valorSeleccionado,
  onSelect,
}) => {
  const respondida = valorSeleccionado !== undefined;

  // Cálculo del puntaje aportado por la opción seleccionada
  let puntosObtenidos = 0;
  if (respondida) {
    puntosObtenidos = pregunta.invertida
      ? (valorSeleccionado === 1 ? 0 : 1)
      : (valorSeleccionado === 1 ? 1 : 0);
  }

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-xs ${
        respondida
          ? 'border-[#8D5B36]'
          : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-${pregunta.id}`}
    >
      {/* Encabezado del ítem */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              respondida
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {pregunta.numero}
          </div>
          <div>
            <h2 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              {pregunta.titulo}
            </h2>
            {pregunta.descripcion && (
              <p className="text-xs text-[#5C4331] mt-0.5 leading-relaxed">
                {pregunta.descripcion}
              </p>
            )}
          </div>
        </div>

        {respondida && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>{puntosObtenidos} pt{puntosObtenidos !== 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      {/* Opciones directas Sí / No */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        {/* Opción Sí (valor 1) */}
        <button
          type="button"
          onClick={() => onSelect(1)}
          aria-pressed={valorSeleccionado === 1}
          className={`tap-target min-h-[48px] px-4 py-2.5 rounded-xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition-all cursor-pointer ${
            valorSeleccionado === 1
              ? 'bg-[#3C2415] border-[#2B1D14] text-white shadow-md ring-2 ring-[#B38E5D]/50'
              : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#F3ECE1] hover:border-[#8D5B36]'
          }`}
        >
          <Check className="w-4 h-4" />
          <span>Sí</span>
        </button>

        {/* Opción No (valor 0) */}
        <button
          type="button"
          onClick={() => onSelect(0)}
          aria-pressed={valorSeleccionado === 0}
          className={`tap-target min-h-[48px] px-4 py-2.5 rounded-xl border-2 flex items-center justify-center gap-2 font-bold text-sm transition-all cursor-pointer ${
            valorSeleccionado === 0
              ? 'bg-[#3C2415] border-[#2B1D14] text-white shadow-md ring-2 ring-[#B38E5D]/50'
              : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#F3ECE1] hover:border-[#8D5B36]'
          }`}
        >
          <X className="w-4 h-4" />
          <span>No</span>
        </button>
      </div>
    </article>
  );
};
