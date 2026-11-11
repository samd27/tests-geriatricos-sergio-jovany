import React, { useState, useEffect } from 'react';
import { Scale, Calculator, ArrowDownRight, ArrowUpRight, Check } from 'lucide-react';

export interface CalculadoraPesoProps {
  pesoActualInicial?: number;
  onCalculo: (porcentaje: number | null, pesoActual: number | null, pesoPrevio: number | null) => void;
}

export const CalculadoraPeso: React.FC<CalculadoraPesoProps> = ({
  pesoActualInicial,
  onCalculo,
}) => {
  const [pesoActual, setPesoActual] = useState<string>(
    pesoActualInicial ? String(pesoActualInicial) : ''
  );
  const [pesoPrevio, setPesoPrevio] = useState<string>('');

  useEffect(() => {
    if (pesoActualInicial && !pesoActual) {
      setPesoActual(String(pesoActualInicial));
    }
  }, [pesoActualInicial]);

  const pActualNum = parseFloat(pesoActual);
  const pPrevioNum = parseFloat(pesoPrevio);

  const tieneDatosValidos =
    !isNaN(pActualNum) && !isNaN(pPrevioNum) && pActualNum > 0 && pPrevioNum > 0;

  const porcentajeCambio = tieneDatosValidos
    ? ((pPrevioNum - pActualNum) / pPrevioNum) * 100
    : null;

  useEffect(() => {
    if (tieneDatosValidos && porcentajeCambio !== null) {
      onCalculo(porcentajeCambio, pActualNum, pPrevioNum);
    }
  }, [pActualNum, pPrevioNum, tieneDatosValidos]);

  const esPerdidaSignificativa = porcentajeCambio !== null && porcentajeCambio >= 5.0;

  return (
    <div className="bg-[#FAF7F2] border border-[#DDD0BF] rounded-xl p-3.5 mb-2">
      <div className="flex items-center gap-2 mb-2.5">
        <Calculator className="w-4 h-4 text-[#7B4D29]" />
        <span className="text-xs sm:text-sm font-bold text-[#2B1D14]">
          Calculadora Oficial de Pérdida Ponderal (Fórmula INGER Anexo 10):
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-[#5C4331] mb-1">
            Peso actual (ropa sin zapatos en kg):
          </label>
          <input
            type="number"
            step="0.1"
            min="20"
            max="300"
            value={pesoActual}
            onChange={(e) => setPesoActual(e.target.value)}
            placeholder="ej. 62.5"
            className="w-full text-xs sm:text-sm px-3 py-1.5 bg-white border border-[#C4B5A0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8D5B36] text-[#2B1D14]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#5C4331] mb-1">
            Peso hace un año (hace 12 meses en kg):
          </label>
          <input
            type="number"
            step="0.1"
            min="20"
            max="300"
            value={pesoPrevio}
            onChange={(e) => setPesoPrevio(e.target.value)}
            placeholder="ej. 68.0"
            className="w-full text-xs sm:text-sm px-3 py-1.5 bg-white border border-[#C4B5A0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8D5B36] text-[#2B1D14]"
          />
        </div>
      </div>

      {porcentajeCambio !== null && (
        <div className="mt-3 pt-2.5 border-t border-[#DDD0BF]/60 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {porcentajeCambio > 0 ? (
              <ArrowDownRight className="w-4 h-4 text-[#991B1B]" />
            ) : (
              <ArrowUpRight className="w-4 h-4 text-[#166534]" />
            )}
            <span className="text-xs font-semibold text-[#5C4331]">
              Variación ponderal:{' '}
              <strong className="text-[#2B1D14]">
                {porcentajeCambio >= 0 ? `Pérdida de ${porcentajeCambio.toFixed(1)}%` : `Ganancia de ${Math.abs(porcentajeCambio).toFixed(1)}%`}
              </strong>{' '}
              ({(pPrevioNum - pActualNum).toFixed(1)} kg)
            </span>
          </div>

          <span
            className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
              esPerdidaSignificativa
                ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
            }`}
          >
            {esPerdidaSignificativa
              ? '≥ 5% · +1 punto FRAIL'
              : '< 5% · 0 puntos'}
          </span>
        </div>
      )}
    </div>
  );
};

