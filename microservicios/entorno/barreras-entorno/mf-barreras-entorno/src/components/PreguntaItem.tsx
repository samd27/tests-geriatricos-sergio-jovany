import React, { useState } from 'react';
import { MessageSquare, Check, X } from 'lucide-react';

interface Props {
  id: string;
  index: number;
  texto: string;
  valor: number | undefined;
  nota: string | undefined;
  onCambiarValor: (id: string, valor: number) => void;
  onCambiarNota: (id: string, nota: string) => void;
}

export const PreguntaItem: React.FC<Props> = ({
  id,
  index,
  texto,
  valor,
  nota,
  onCambiarValor,
  onCambiarNota,
}) => {
  const [mostrarNota, setMostrarNota] = useState(Boolean(nota && nota.trim().length > 0));

  return (
    <div className="p-4 bg-white rounded-xl border-2 border-[#DDD0BF] transition-all hover:border-[#8D5B36] shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3 flex-1 pr-2">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm transition-colors ${
              valor !== undefined
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {index}
          </div>
          <p className="text-sm font-semibold text-[#2B1D14] leading-relaxed pt-0.5">
            {texto}
          </p>
        </div>

        {/* Botonera de Opciones Dicotómicas con Tap Targets de 48px */}
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
          <button
            type="button"
            onClick={() => onCambiarValor(id, 1)}
            aria-pressed={valor === 1}
            className={`tap-target min-w-[70px] flex-1 sm:flex-initial px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
              valor === 1
                ? 'bg-[#3C2415] text-white shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#3C2415] hover:bg-[#DFD5C4]'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>Sí</span>
          </button>

          <button
            type="button"
            onClick={() => onCambiarValor(id, 0)}
            aria-pressed={valor === 0}
            className={`tap-target px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
              valor === 0
                ? 'bg-[#5C4331] text-white shadow-md ring-2 ring-[#5C4331] ring-offset-1'
                : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#3C2415] hover:bg-[#DFD5C4]'
            }`}
          >
            <X className="w-4 h-4" />
            <span>No</span>
          </button>

          <button
            type="button"
            onClick={() => setMostrarNota(!mostrarNota)}
            title="Agregar observación clínica"
            aria-label="Agregar observación clínica"
            aria-expanded={mostrarNota}
            aria-controls={`nota-${id}`}
            className={`tap-target px-3 py-2 rounded-lg text-sm flex items-center justify-center transition-all cursor-pointer ${
              mostrarNota || (nota && nota.trim().length > 0)
                ? 'bg-[#FDFBF7] border-2 border-[#8D5B36] text-[#691C32] shadow-xs'
                : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#5C4331] hover:bg-[#DFD5C4]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Campo Desplegable de Observaciones */}
      {mostrarNota && (
        <div className="mt-3 pt-3 border-t border-[#DDD0BF] animate-fadeIn">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`nota-${id}`} className="block text-xs font-bold text-[#5C4331]">
              Observaciones clínicas (máx. 255 caracteres):
            </label>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                (nota?.length || 0) >= 240 ? 'text-[#B91C1C] font-bold' : 'text-[#8C7A6B]'
              }`}
            >
              {nota?.length || 0}/255
            </span>
          </div>
          <input
            id={`nota-${id}`}
            type="text"
            maxLength={255}
            value={nota || ''}
            onChange={(e) => onCambiarNota(id, e.target.value.slice(0, 255))}
            placeholder="Escriba aquí observaciones o detalles clínicos observados..."
            className="w-full px-3 py-2 text-base bg-[#FAF7F2] border-2 border-[#B8A995] rounded-lg focus:bg-white focus:border-[#691C32] text-[#2B1D14] transition-colors outline-none"
          />
        </div>
      )}
    </div>
  );
};
