import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PreguntaG8Config } from '../types/g8.types';

export interface CriterioCardProps {
  pregunta: PreguntaG8Config;
  valorSeleccionado: number | undefined;
  onSeleccionar: (valor: number) => void;
}

export const CriterioCard: React.FC<CriterioCardProps> = ({
  pregunta,
  valorSeleccionado,
  onSeleccionar,
}) => {
  const respondido = valorSeleccionado !== undefined && valorSeleccionado !== null;

  return (
    <article
      className="bg-[#FAF7F2] rounded-2xl p-4 sm:p-5 border-2 border-[#D5C9B8] shadow-xs hover:border-[#B38E5D] transition-all mb-4"
      aria-labelledby={`titulo-${pregunta.id}`}
    >
      {/* Cabecera del Criterio */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border transition-all ${
              respondido
                ? 'bg-[#691C32] text-white border-[#691C32] shadow-xs'
                : 'bg-[#EFE8DC] text-[#6D411F] border-[#DDD0BF]'
            }`}
          >
            {pregunta.numero}
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] bg-[#EFE8DC] px-2 py-0.5 rounded border border-[#DDD0BF]">
              Reactivo {pregunta.numero} de 8
            </span>
            <h2 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug mt-1">
              {pregunta.titulo}
            </h2>
            {pregunta.instruccion && (
              <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
                {pregunta.instruccion}
              </p>
            )}
          </div>
        </div>

        {/* Badge de estado respondido */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {respondido && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Respondido</span>
            </div>
          )}
        </div>
      </div>

      {/* Opciones de respuesta */}
      <div
        className={`grid grid-cols-1 gap-2.5 mt-3 ${
          pregunta.opciones.length > 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'
        }`}
        role="radiogroup"
        aria-labelledby={`titulo-${pregunta.id}`}
      >
        {pregunta.opciones.map((opcion) => {
          const seleccionada = valorSeleccionado === opcion.valor;

          return (
            <button
              key={String(opcion.valor)}
              type="button"
              onClick={() => onSeleccionar(opcion.valor)}
              className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative active:scale-[0.99] cursor-pointer ${
                seleccionada
                  ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                  : 'bg-[#FAF7F2] border-[#C4B5A0] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
              }`}
              role="radio"
              aria-checked={seleccionada}
            >
              {/* Indicador visual: Radio circular */}
              <div
                className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                  seleccionada ? 'border-white bg-[#691C32]' : 'border-[#7B6553] bg-white'
                }`}
                aria-hidden="true"
              >
                {seleccionada && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-bold block ${seleccionada ? 'text-white' : 'text-[#2B1D14]'}`}>
                    {opcion.etiqueta}
                  </span>
                  <span
                    className={`text-xs font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                      seleccionada
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EFE8DC] text-[#7B4D29]'
                    }`}
                  >
                    {opcion.valor} {opcion.valor === 1 ? 'pt' : 'pts'}
                  </span>
                </div>

                {opcion.descripcion && (
                  <p className={`text-xs mt-1 leading-relaxed ${seleccionada ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
                    {opcion.descripcion}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </article>
  );
};
