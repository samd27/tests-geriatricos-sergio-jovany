import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp, Check, AlertCircle } from 'lucide-react';
import { ENFERMEDADES_OFICIALES_FRAIL } from '../data/catalogoCriterios';

export interface EnfermedadesSelectorProps {
  enfermedadesSeleccionadas: string[];
  onChange: (nuevasEnfermedades: string[]) => void;
}

export const EnfermedadesSelector: React.FC<EnfermedadesSelectorProps> = ({
  enfermedadesSeleccionadas,
  onChange,
}) => {
  const [desplegado, setDesplegado] = useState<boolean>(true);

  const toggleEnfermedad = (enfermedad: string) => {
    if (enfermedadesSeleccionadas.includes(enfermedad)) {
      onChange(enfermedadesSeleccionadas.filter((e) => e !== enfermedad));
    } else {
      onChange([...enfermedadesSeleccionadas, enfermedad]);
    }
  };

  const total = enfermedadesSeleccionadas.length;
  const esMultimorbilidad = total >= 5;

  return (
    <div className="bg-[#FAF7F2] border border-[#DDD0BF] rounded-xl p-3.5 mb-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#7B4D29]" />
          <span className="text-xs sm:text-sm font-bold text-[#2B1D14]">
            Lista de 11 Comorbilidades (Anexo 10 INGER):
          </span>
          <span
            className={`text-xs font-black px-2 py-0.5 rounded-full border ${
              esMultimorbilidad
                ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
            }`}
          >
            {total} de 11 ({esMultimorbilidad ? '≥ 5 · +1 punto FRAIL' : '0-4 · 0 puntos'})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDesplegado(!desplegado)}
          className="text-xs font-bold text-[#7B4D29] hover:text-[#5C3D24] flex items-center gap-1 cursor-pointer"
        >
          <span>{desplegado ? 'Ocultar lista' : 'Desplegar lista'}</span>
          {desplegado ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {desplegado && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#DDD0BF]/60">
          {ENFERMEDADES_OFICIALES_FRAIL.map((item, idx) => {
            const marcada = enfermedadesSeleccionadas.includes(item);
            return (
              <label
                key={item}
                className={`flex items-start gap-2.5 p-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                  marcada
                    ? 'bg-[#EFE8DC] border-[#8D5B36] text-[#2B1D14] font-semibold'
                    : 'bg-white border-[#DDD0BF] text-[#5C4331] hover:bg-[#F3ECE1]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={marcada}
                  onChange={() => toggleEnfermedad(item)}
                  className="mt-0.5 rounded text-[#7B4D29] focus:ring-[#7B4D29] accent-[#7B4D29] w-4 h-4 cursor-pointer shrink-0"
                />
                <span className="leading-tight">
                  <span className="font-bold text-[#7B4D29] mr-1">{idx + 1}.</span>
                  {item}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

