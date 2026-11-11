import React, { useState } from 'react';
import { MessageSquare, CheckCircle2 } from 'lucide-react';
import { CriterioConfig } from '../types/frail.types';

export interface CriterioCardProps {
  criterio: CriterioConfig;
  valorSeleccionado: number | undefined;
  nota?: string;
  unidadPuntos?: string;
  onSeleccionar: (valor: number) => void;
  onCambiarNota?: (nota: string) => void;
  permitirNota?: boolean;
  children?: React.ReactNode;
}

export const CriterioCard: React.FC<CriterioCardProps> = ({
  criterio,
  valorSeleccionado,
  nota = '',
  unidadPuntos = 'pt',
  onSeleccionar,
  onCambiarNota,
  permitirNota = true,
  children,
}) => {
  const [mostrarNota, setMostrarNota] = useState<boolean>(Boolean(nota && nota.trim().length > 0));
  const respondido = valorSeleccionado !== undefined;

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-${criterio.id}`}
    >
      {/* Encabezado del criterio / reactivo */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              respondido
                ? 'bg-[#3C2415] text-white border border-[#2B1D14]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {criterio.numero}
          </div>
          <div>
            <h2 id={`titulo-${criterio.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              {criterio.numero}. {criterio.titulo}
            </h2>
            {criterio.definicion && (
              <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
                {criterio.definicion}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {respondido && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>
                {criterio.id === 'FATIGA'
                  ? valorSeleccionado === 1 || valorSeleccionado === 2
                    ? '1 pt'
                    : '0 pts'
                  : valorSeleccionado === 1
                  ? '1 pt'
                  : '0 pts'}
              </span>
            </div>
          )}

          {permitirNota && onCambiarNota && (
            <button
              type="button"
              onClick={() => setMostrarNota(!mostrarNota)}
              title="Agregar observación clínica"
              aria-label="Agregar observación clínica"
              aria-expanded={mostrarNota}
              aria-controls={`nota-${criterio.id}`}
              className={`tap-target px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                mostrarNota || (nota && nota.trim().length > 0)
                  ? 'bg-[#FDFBF7] border-2 border-[#8D5B36] text-[#3C2415] shadow-xs'
                  : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#5C4331] hover:bg-[#DFD5C4]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Observación</span>
            </button>
          )}
        </div>
      </div>

      {/* Contenido interactivo complementario (calculadora de peso, selector de enfermedades) */}
      {children && <div className="mb-3.5">{children}</div>}

      {/* Rejilla de opciones de respuesta */}
      <div className={`grid grid-cols-1 gap-2.5 ${criterio.opciones.length > 2 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'} mt-2`}>
        {criterio.opciones.map((opcion) => {
          const seleccionada = valorSeleccionado === opcion.valor;
          const esRiesgo = opcion.conRiesgo;

          return (
            <button
              key={String(opcion.valor)}
              type="button"
              onClick={() => onSeleccionar(opcion.valor)}
              aria-pressed={seleccionada}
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
                  seleccionada ? 'border-white bg-[#5A3A25]' : 'border-[#C4B5A0] bg-white'
                }`}
              >
                {seleccionada && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span className={`text-sm font-bold ${seleccionada ? 'text-white' : 'text-[#2B1D14]'}`}>
                    {opcion.titulo}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Badge con tono café para evitar mezcla excesiva de colores (estilo Braden) */}
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                        seleccionada
                          ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                          : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                      }`}
                    >
                      {esRiesgo ? 'Criterio fragilidad' : 'Sin fragilidad'}
                    </span>

                    <span
                      className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded border ${
                        seleccionada
                          ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                          : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                      }`}
                    >
                      {criterio.id === 'FATIGA'
                        ? opcion.valor === 1 || opcion.valor === 2
                          ? '1 pt'
                          : '0 pts'
                        : opcion.valor === 1
                        ? '1 pt'
                        : '0 pts'}
                    </span>
                  </div>
                </div>

                {opcion.descripcion && (
                  <p className={`text-xs mt-1.5 leading-relaxed ${seleccionada ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
                    {opcion.descripcion}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Campo opcional de observación clínica por criterio */}
      {mostrarNota && onCambiarNota && (
        <div id={`nota-${criterio.id}`} className="mt-3.5 pt-3 border-t border-[#DDD0BF]">
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor={`input-nota-${criterio.id}`}
              className="block text-xs font-bold text-[#5C4331]"
            >
              Observación clínica para {criterio.titulo} (máx. 255 caracteres):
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
            id={`input-nota-${criterio.id}`}
            type="text"
            value={nota}
            onChange={(e) => onCambiarNota(e.target.value.slice(0, 255))}
            placeholder={`Anotaciones médicas sobre ${criterio.titulo.toLowerCase()}...`}
            maxLength={255}
            className="w-full px-3 py-2 text-base border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#8C7A6B] focus:border-[#8D5B36] focus:ring-1 focus:ring-[#8D5B36] outline-none transition-all"
          />
        </div>
      )}
    </article>
  );
};
