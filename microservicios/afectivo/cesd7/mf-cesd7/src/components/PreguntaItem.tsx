import React from 'react';
import { PreguntaConfig } from '../types/cesd7.types';
import { CheckCircle2, RotateCw } from 'lucide-react';

interface PreguntaItemProps {
  pregunta: PreguntaConfig;
  valorSeleccionado?: number; // 0, 1, 2, 3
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
      ? 3 - valorSeleccionado
      : valorSeleccionado;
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
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
                {pregunta.titulo}
              </h2>
              {pregunta.invertida && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EDE6DC] border border-[#CBBCA7] text-[#7B4D29] text-[10px] font-extrabold tracking-wide uppercase">
                  <RotateCw className="w-3 h-3 text-[#7B4D29]" />
                  Ítem Invertido
                </span>
              )}
            </div>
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

      {/* 4 Opciones de Escala Likert (0 a 3) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-3">
        {pregunta.opciones.map((opcion) => {
          const seleccionada = valorSeleccionado === opcion.valor;
          const puntosDeEstaOpcion = pregunta.invertida ? 3 - opcion.valor : opcion.valor;

          return (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => onSelect(opcion.valor)}
              aria-pressed={seleccionada}
              className={`tap-target min-h-[52px] p-3 rounded-xl border-2 flex flex-col items-start justify-center transition-all cursor-pointer text-left relative ${
                seleccionada
                  ? 'bg-[#3C2415] border-[#2B1D14] text-white shadow-md ring-2 ring-[#B38E5D]/50'
                  : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#F3ECE1] hover:border-[#8D5B36]'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-bold text-xs sm:text-sm">
                  {opcion.texto}
                </span>
                <span
                  className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                    seleccionada
                      ? 'bg-[#5A3A25] text-[#E5D5C0]'
                      : 'bg-[#EDE6DC] text-[#7B4D29]'
                  }`}
                >
                  {puntosDeEstaOpcion} pt{puntosDeEstaOpcion !== 1 ? 's' : ''}
                </span>
              </div>
              {opcion.subtexto && (
                <span
                  className={`text-[11px] mt-1 ${
                    seleccionada ? 'text-[#D6C2A9]' : 'text-[#7A6250]'
                  }`}
                >
                  {opcion.subtexto}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </article>
  );
};

