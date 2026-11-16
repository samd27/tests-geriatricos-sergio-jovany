import React from 'react';
import { PreguntaDiazVeigaConfig } from '../types/diazVeiga.types';

export interface CriterioCardProps {
  pregunta: PreguntaDiazVeigaConfig;
  numeroVisual: number | string;
  valorSeleccionado: number | undefined;
  nota?: string;
  onSeleccionar: (valor: number) => void;
  onCambiarNota?: (nota: string) => void;
  permitirNota?: boolean;
}

export const CriterioCard: React.FC<CriterioCardProps> = ({
  pregunta,
  numeroVisual,
  valorSeleccionado,
  onSeleccionar,
}) => {
  const respondido = valorSeleccionado !== undefined;

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-${pregunta.id}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              respondido
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {numeroVisual}
          </div>
          <div>
            <h3 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              {pregunta.titulo}
            </h3>
            {pregunta.instruccion && (
              <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
                {pregunta.instruccion}
              </p>
            )}
          </div>
        </div>
      </div>

      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 mt-3"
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
              className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative active:scale-[0.99] ${
                seleccionada
                  ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                  : 'bg-[#FAF7F2] border-[#C4B5A0] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
              }`}
              role="radio"
              aria-checked={seleccionada}
            >
              <div
                className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                  seleccionada ? 'border-white bg-[#691C32]' : 'border-[#7B6553] bg-white'
                }`}
                aria-hidden="true"
              >
                {seleccionada && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>

              <div className="flex-1 min-w-0">
                <span className={`text-sm font-bold block ${seleccionada ? 'text-white' : 'text-[#2B1D14]'}`}>
                  {opcion.etiqueta}
                </span>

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

