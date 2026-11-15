import React, { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { PreguntaDiazVeigaConfig } from '../types/diazVeiga.types';

export interface CriterioCardProps {
  pregunta: PreguntaDiazVeigaConfig;
  numeroVisual: number;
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
  nota = '',
  onSeleccionar,
  onCambiarNota,
  permitirNota = true,
}) => {
  const [mostrarNota, setMostrarNota] = useState<boolean>(Boolean(nota && nota.trim().length > 0));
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

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {permitirNota && onCambiarNota && (
            <button
              type="button"
              onClick={() => setMostrarNota(!mostrarNota)}
              title="Agregar observación clínica o especificación"
              aria-label={`Agregar observación clínica para ${pregunta.titulo}`}
              aria-expanded={mostrarNota}
              aria-controls={`nota-${pregunta.id}`}
              className={`tap-target px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                mostrarNota || (nota && nota.trim().length > 0)
                  ? 'bg-[#FDFBF7] border-2 border-[#8D5B36] text-[#691C32] shadow-xs'
                  : 'bg-[#EFE8DC] border border-[#9E8B73] text-[#3C2415] hover:bg-[#DFD5C4]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Observación</span>
            </button>
          )}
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

      {permitirNota && mostrarNota && onCambiarNota && (
        <div className="mt-3 pt-3 border-t border-[#DDD0BF]">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`nota-${pregunta.id}`} className="block text-xs font-bold text-[#5C4331]">
              {pregunta.placeholderEspecificar || `Observación clínica para este reactivo:`}
            </label>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                (nota?.length || 0) >= 240 ? 'text-[#B91C1C] font-bold' : 'text-[#5C4331]'
              }`}
            >
              {nota?.length || 0}/255
            </span>
          </div>
          <input
            id={`nota-${pregunta.id}`}
            type="text"
            value={nota}
            onChange={(e) => onCambiarNota(e.target.value.slice(0, 255))}
            placeholder={pregunta.placeholderEspecificar || 'Anotaciones clínicas relevantes...'}
            className="w-full px-3 py-2 text-sm border-2 border-[#C4B5A0] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#5C4331]/70 focus:border-[#691C32] transition-all"
            maxLength={255}
          />
        </div>
      )}
    </article>
  );
};

