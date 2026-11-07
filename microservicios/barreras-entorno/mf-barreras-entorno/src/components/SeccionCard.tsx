import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { DimensionClinica } from '../types/barreras.types';
import { PreguntaItem } from './PreguntaItem';

interface Props {
  seccion: DimensionClinica;
  numeroSeccion: number;
  respuestas: Record<string, number>;
  notas: Record<string, string>;
  onCambiarValor: (id: string, valor: number) => void;
  onCambiarNota: (id: string, nota: string) => void;
}

export const SeccionCard: React.FC<Props> = ({
  seccion,
  numeroSeccion,
  respuestas,
  notas,
  onCambiarValor,
  onCambiarNota,
}) => {
  const [abierta, setAbierta] = useState(true);

  // Filtrado de preguntas activas según condiciones
  const preguntasActivas = seccion.preguntas.filter(
    (p) => !p.condicion || p.condicion(respuestas)
  );

  const respondidas = preguntasActivas.filter((p) => respuestas[p.id] !== undefined).length;
  const total = preguntasActivas.length;
  const completa = respondidas === total && total > 0;

  // Título sin el prefijo "1. ", "2. ", etc., ya que el número va en el cuadrado
  const tituloLimpio = seccion.titulo.replace(/^\d+\.\s*/, '');

  return (
    <div className="bg-[#FAF7F2] rounded-xl shadow-sm border-2 border-[#D5C9B8] overflow-hidden mb-5 transition-all hover:border-[#8D5B36] hover:shadow-md">
      <button
        type="button"
        id={`seccion-header-${seccion.id}`}
        onClick={() => setAbierta(!abierta)}
        aria-expanded={abierta}
        aria-controls={`seccion-panel-${seccion.id}`}
        className="w-full px-5 py-4 flex items-center justify-between text-left bg-[#FAF7F2] hover:bg-[#EDE4D6] transition-colors border-b-2 border-[#DDD0BF] cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              completa
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {numeroSeccion}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#2B1D14]">{tituloLimpio}</h2>
            <p className="text-xs sm:text-sm text-[#5C4331] mt-0.5">{seccion.descripcion}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums border ${
              completa ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]' : 'bg-[#EFE8DC] text-[#3C2415] border-[#C4B5A0]'
            }`}
          >
            {respondidas} de {total}
          </span>
          {abierta ? <ChevronUp className="w-5 h-5 text-[#7B4D29]" /> : <ChevronDown className="w-5 h-5 text-[#7B4D29]" />}
        </div>
      </button>

      {abierta && (
        <div
          id={`seccion-panel-${seccion.id}`}
          role="region"
          aria-labelledby={`seccion-header-${seccion.id}`}
          className="p-4 sm:p-5 space-y-3.5 bg-[#F5F1EB]/60"
        >
          {preguntasActivas.map((pregunta, idx) => (
            <PreguntaItem
              key={pregunta.id}
              id={pregunta.id}
              index={idx + 1}
              texto={pregunta.texto}
              valor={respuestas[pregunta.id]}
              nota={notas[pregunta.id]}
              onCambiarValor={onCambiarValor}
              onCambiarNota={onCambiarNota}
            />
          ))}
        </div>
      )}
    </div>
  );
};
