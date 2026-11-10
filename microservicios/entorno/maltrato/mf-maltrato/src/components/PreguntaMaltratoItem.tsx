import React from 'react';
import { PreguntaMaltrato, AfectacionDetalle } from '../types/maltrato.types';
import {
  OPCIONES_FRECUENCIA,
  OPCIONES_ANIOS,
  OPCIONES_PARENTESCO,
  OPCIONES_SEXO_AGRESOR,
} from '../data/catalogoPreguntas';
import { AlertCircle, Check, HelpCircle } from 'lucide-react';

interface Props {
  pregunta: PreguntaMaltrato;
  valor?: number;
  detalle?: AfectacionDetalle;
  onCambiarRespuesta: (reactivo: string, valor: number) => void;
  onCambiarDetalle: (reactivo: string, detalle: AfectacionDetalle) => void;
  deshabilitado?: boolean;
}

export const PreguntaMaltratoItem: React.FC<Props> = ({
  pregunta,
  valor,
  detalle = {},
  onCambiarRespuesta,
  onCambiarDetalle,
  deshabilitado = false,
}) => {
  const esSi = valor === 1;
  const esNo = valor === 0;

  const handleSeleccionar = (nuevoValor: number) => {
    if (deshabilitado) return;
    onCambiarRespuesta(pregunta.id, nuevoValor);
    if (nuevoValor === 0) {
      // Limpiar detalle al marcar "No"
      onCambiarDetalle(pregunta.id, {});
    } else if (nuevoValor === 1 && !detalle.frecuencia) {
      // Inicializar valores por defecto si es "Sí"
      onCambiarDetalle(pregunta.id, {
        frecuencia: 2, // Pocas veces
        anios: 1,      // 1 año o menos
        parentesco: 'Hijo / Hija',
        sexoAgresor: 'Hombre',
      });
    }
  };

  const actualizarCampoDetalle = <K extends keyof AfectacionDetalle>(
    campo: K,
    val: AfectacionDetalle[K]
  ) => {
    onCambiarDetalle(pregunta.id, {
      ...detalle,
      [campo]: val,
    });
  };

  return (
    <article
      className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 mb-4 ${
        esSi
          ? 'bg-[#FEF2F2]/60 border-[#FECACA] shadow-sm'
          : esNo
          ? 'bg-[#FAF7F2] border-[#DDD0BF] hover:border-[#8D5B36]'
          : 'bg-[#FAF7F2] border-[#E8DFC8]'
      }`}
      aria-labelledby={`titulo-pregunta-${pregunta.id}`}
    >
      {/* Encabezado del Reactivo */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
              esSi
                ? 'bg-[#DC2626] text-white'
                : esNo
                ? 'bg-[#5A3A25] text-white'
                : 'bg-[#EDE6DC] text-[#7B4D29]'
            }`}
          >
            {pregunta.numero}
          </span>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29] block">
              {pregunta.dominioEtiqueta}
            </span>
            <h3
              id={`titulo-pregunta-${pregunta.id}`}
              className="text-base sm:text-lg font-bold text-[#2B1D14] leading-snug"
            >
              {pregunta.enunciado}
            </h3>
          </div>
        </div>
      </div>

      {/* Botones de Selección Principal Sí / No (Táctiles, >=48px) */}
      <div className="grid grid-cols-2 gap-3 mb-2">
        <button
          type="button"
          onClick={() => handleSeleccionar(0)}
          disabled={deshabilitado}
          className={`min-h-[48px] py-2.5 px-4 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer border ${
            esNo
              ? 'bg-[#5A3A25] text-white border-[#3C2415] shadow-sm'
              : 'bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#2B1D14] border-[#DDD0BF]'
          }`}
          aria-pressed={esNo}
        >
          {esNo && <Check className="w-4 h-4 stroke-[3]" />}
          <span>0. No</span>
        </button>

        <button
          type="button"
          onClick={() => handleSeleccionar(1)}
          disabled={deshabilitado}
          className={`min-h-[48px] py-2.5 px-4 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer border ${
            esSi
              ? 'bg-[#DC2626] text-white border-[#B91C1C] shadow-sm animate-pulse-short'
              : 'bg-[#FAF7F2] hover:bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
          }`}
          aria-pressed={esSi}
        >
          {esSi && <AlertCircle className="w-4 h-4 stroke-[3]" />}
          <span>1. Sí (Posible Maltrato)</span>
        </button>
      </div>

      {/* Panel Expandible Condicional (Columnas B, C, D, E) */}
      {esSi && (
        <div className="mt-4 p-3.5 sm:p-4 rounded-xl bg-white border border-[#FECACA] shadow-xs animate-fadeIn">
          <div className="flex items-center gap-1.5 mb-3 text-xs font-bold text-[#991B1B] uppercase tracking-wider">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Caracterización del Maltrato</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Columna B: Frecuencia */}
            <div>
              <label className="block text-xs font-bold text-[#2B1D14] mb-1">
                B. ¿Esto ocurrió...? <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={detalle.frecuencia ?? 2}
                onChange={(e) => actualizarCampoDetalle('frecuencia', Number(e.target.value))}
                disabled={deshabilitado}
                className="w-full bg-[#FAF7F2] border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent"
              >
                {OPCIONES_FRECUENCIA.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.valor}. {op.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            {/* Columna C: Temporalidad */}
            <div>
              <label className="block text-xs font-bold text-[#2B1D14] mb-1">
                C. ¿Desde hace cuántos años ocurre? <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={detalle.anios ?? 1}
                onChange={(e) => actualizarCampoDetalle('anios', Number(e.target.value))}
                disabled={deshabilitado}
                className="w-full bg-[#FAF7F2] border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent"
              >
                {OPCIONES_ANIOS.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            {/* Columna D: Parentesco del Agresor */}
            <div>
              <label className="block text-xs font-bold text-[#2B1D14] mb-1">
                D. Parentesco del responsable <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={detalle.parentesco ?? 'Hijo / Hija'}
                onChange={(e) => actualizarCampoDetalle('parentesco', e.target.value)}
                disabled={deshabilitado}
                className="w-full bg-[#FAF7F2] border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent"
              >
                {OPCIONES_PARENTESCO.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Columna E: Sexo del Agresor */}
            <div>
              <label className="block text-xs font-bold text-[#2B1D14] mb-1">
                E. ¿Es hombre o mujer? <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={detalle.sexoAgresor ?? 'Hombre'}
                onChange={(e) => actualizarCampoDetalle('sexoAgresor', e.target.value)}
                disabled={deshabilitado}
                className="w-full bg-[#FAF7F2] border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent"
              >
                {OPCIONES_SEXO_AGRESOR.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

