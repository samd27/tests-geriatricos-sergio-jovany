import React, { useState } from 'react';
import { MessageSquare, CheckCircle2 } from 'lucide-react';
import { PreguntaOarsConfig } from '../types/oars.types';

export interface CriterioCardProps {
  pregunta: PreguntaOarsConfig;
  valorSeleccionado: number | undefined;
  nota?: string;
  onSeleccionar: (valor: number) => void;
  onCambiarNota?: (nota: string) => void;
  permitirNota?: boolean;
}

export const CriterioCard: React.FC<CriterioCardProps> = ({
  pregunta,
  valorSeleccionado,
  nota = '',
  onSeleccionar,
  onCambiarNota,
  permitirNota = true,
}) => {
  const [mostrarNota, setMostrarNota] = useState<boolean>(Boolean(nota && nota.trim().length > 0));
  const respondido = valorSeleccionado !== undefined;

  // Encontrar etiqueta seleccionada
  const opcionSeleccionada = pregunta.opciones.find((o) => o.valor === valorSeleccionado);

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-${pregunta.id}`}
    >
      {/* Encabezado del reactivo OARS */}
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
            {pregunta.numero}
          </div>
          <div>
            <h2 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              {pregunta.titulo}
            </h2>
            {pregunta.instruccion && (
              <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
                {pregunta.instruccion}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {respondido && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span className="truncate max-w-[130px] sm:max-w-none">
                {opcionSeleccionada?.etiqueta || `Opción ${valorSeleccionado}`}
              </span>
            </div>
          )}

          {permitirNota && onCambiarNota && (
            <button
              type="button"
              onClick={() => setMostrarNota(!mostrarNota)}
              title="Agregar observación clínica o especificación"
              aria-label="Agregar observación clínica"
              aria-expanded={mostrarNota}
              aria-controls={`nota-${pregunta.id}`}
              className={`tap-target px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mostrarNota || (nota && nota.trim().length > 0)
                  ? 'bg-[#FDFBF7] border-2 border-[#8D5B36] text-[#691C32] shadow-xs'
                  : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#5C4331] hover:bg-[#DFD5C4]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {pregunta.requiereEspecificar ? 'Especificar / Nota' : 'Observación'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Rejilla de opciones de respuesta: PALETA OFICIAL INSTITUCIONAL */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 mt-3">
        {pregunta.opciones.map((opcion) => {
          const seleccionada = valorSeleccionado === opcion.valor;

          return (
            <button
              key={String(opcion.valor)}
              type="button"
              onClick={() => onSeleccionar(opcion.valor)}
              className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative cursor-pointer active:scale-[0.99] ${
                seleccionada
                  ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                  : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
              }`}
              role="radio"
              aria-checked={seleccionada}
            >
              <div
                className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                  seleccionada ? 'border-white bg-[#691C32]' : 'border-[#C4B5A0] bg-white'
                }`}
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

      {/* Campo Desplegable de Especificaciones u Observaciones Clínicas */}
      {permitirNota && mostrarNota && onCambiarNota && (
        <div className="mt-3 pt-3 border-t border-[#DDD0BF] animate-fadeIn">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`nota-${pregunta.id}`} className="block text-xs font-bold text-[#5C4331]">
              {pregunta.placeholderEspecificar || `Observaciones clínicas para la pregunta ${pregunta.numero}:`}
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
            id={`nota-${pregunta.id}`}
            type="text"
            value={nota}
            onChange={(e) => onCambiarNota(e.target.value.slice(0, 255))}
            placeholder={pregunta.placeholderEspecificar || "Anotaciones clínicas relevantes para esta pregunta..."}
            className="w-full px-3 py-2 text-base border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#8C7A6B] focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
            maxLength={255}
          />
        </div>
      )}
    </article>
  );
};

