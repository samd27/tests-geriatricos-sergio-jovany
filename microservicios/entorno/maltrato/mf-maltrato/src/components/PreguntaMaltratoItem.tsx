import React from 'react';
import { PreguntaMaltrato, AfectacionDetalle } from '../types/maltrato.types';
import {
  OPCIONES_FRECUENCIA,
  OPCIONES_ANIOS,
  OPCIONES_PARENTESCO,
  OPCIONES_SEXO_AGRESOR,
} from '../data/catalogoPreguntas';
import { CheckCircle2, AlertCircle } from 'lucide-react';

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
  const respondido = valor !== undefined;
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
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-pregunta-${pregunta.id}`}
    >
      {/* Encabezado del Reactivo */}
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
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29] block">
              {pregunta.dominioEtiqueta}
            </span>
            <h3
              id={`titulo-pregunta-${pregunta.id}`}
              className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug"
            >
              {pregunta.numero}. {pregunta.enunciado}
            </h3>
          </div>
        </div>

        {respondido && (
          <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{esSi ? '1 pt (Sospecha)' : '0 pts'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Rejilla de opciones de respuesta: PALETA OFICIAL INSTITUCIONAL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
        {/* Opción 0. No */}
        <button
          type="button"
          onClick={() => handleSeleccionar(0)}
          disabled={deshabilitado}
          className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative cursor-pointer active:scale-[0.99] ${
            esNo
              ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
              : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
          }`}
          role="radio"
          aria-checked={esNo}
        >
          <div
            className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
              esNo ? 'border-white bg-[#691C32]' : 'border-[#C4B5A0] bg-white'
            }`}
          >
            {esNo && <div className="w-2 h-2 rounded-full bg-white" />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className={`text-sm font-bold ${esNo ? 'text-white' : 'text-[#2B1D14]'}`}>
                No
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                    esNo
                      ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                      : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                  }`}
                >
                  Sin sospecha
                </span>

                <span
                  className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded border ${
                    esNo
                      ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                      : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                  }`}
                >
                  0 pts
                </span>
              </div>
            </div>

            <p className={`text-xs mt-1 leading-relaxed ${esNo ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
              Niega la presencia de esta situación
            </p>
          </div>
        </button>

        {/* Opción 1. Sí */}
        <button
          type="button"
          onClick={() => handleSeleccionar(1)}
          disabled={deshabilitado}
          className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative cursor-pointer active:scale-[0.99] ${
            esSi
              ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
              : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
          }`}
          role="radio"
          aria-checked={esSi}
        >
          <div
            className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
              esSi ? 'border-white bg-[#691C32]' : 'border-[#C4B5A0] bg-white'
            }`}
          >
            {esSi && <div className="w-2 h-2 rounded-full bg-white" />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className={`text-sm font-bold ${esSi ? 'text-white' : 'text-[#2B1D14]'}`}>
                Sí
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                    esSi
                      ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                      : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                  }`}
                >
                  Con sospecha
                </span>

                <span
                  className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded border ${
                    esSi
                      ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                      : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                  }`}
                >
                  1 pt
                </span>
              </div>
            </div>

            <p className={`text-xs mt-1 leading-relaxed ${esSi ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
              Afirma la presencia de la situación descrita
            </p>
          </div>
        </button>
      </div>

      {/* Panel Expandible Condicional (Columnas B, C, D, E) en Paleta Institucional */}
      {esSi && (
        <div className="mt-3 p-3.5 sm:p-4 rounded-xl bg-[#FAF7F2] border-2 border-[#DDD0BF] shadow-xs animate-fadeIn">
          <div className="flex items-center gap-1.5 mb-3 text-xs font-bold text-[#7B4D29] uppercase tracking-wider">
            <AlertCircle className="w-4 h-4 text-[#7B4D29] shrink-0" />
            <span>Caracterización de la Sospecha</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Columna B: Frecuencia */}
            <div>
              <label className="block text-xs font-bold text-[#2B1D14] mb-1">
                B. ¿Esto ocurrió...?
              </label>
              <select
                value={detalle.frecuencia ?? 2}
                onChange={(e) => actualizarCampoDetalle('frecuencia', Number(e.target.value))}
                disabled={deshabilitado}
                className="w-full bg-white border-2 border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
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
                C. ¿Desde hace cuántos años ocurre?
              </label>
              <select
                value={detalle.anios ?? 1}
                onChange={(e) => actualizarCampoDetalle('anios', Number(e.target.value))}
                disabled={deshabilitado}
                className="w-full bg-white border-2 border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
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
                D. Parentesco del responsable
              </label>
              <select
                value={detalle.parentesco ?? 'Hijo / Hija'}
                onChange={(e) => actualizarCampoDetalle('parentesco', e.target.value)}
                disabled={deshabilitado}
                className="w-full bg-white border-2 border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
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
                E. ¿Es hombre o mujer?
              </label>
              <select
                value={detalle.sexoAgresor ?? 'Hombre'}
                onChange={(e) => actualizarCampoDetalle('sexoAgresor', e.target.value)}
                disabled={deshabilitado}
                className="w-full bg-white border-2 border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-lg px-2.5 py-2 font-medium focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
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
