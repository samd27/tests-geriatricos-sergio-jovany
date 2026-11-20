import React from 'react';
import { COMORBILIDADES_LISTA } from '../data/catalogoPreguntasCarg';

export interface ComorbilidadesCardProps {
  respuestas: Record<string, number>;
  onSeleccionar: (key: string, valor: number) => void;
}

export const ComorbilidadesCard: React.FC<ComorbilidadesCardProps> = ({
  respuestas,
  onSeleccionar,
}) => {
  return (
    <article
      className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all shadow-sm"
      aria-labelledby="titulo-comorbilidades-19"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] flex items-center justify-center font-extrabold text-xs sm:text-sm shrink-0 shadow-sm">
            19
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Paciente / Cuidador · Salud y Comorbilidades
            </span>
            <h2 id="titulo-comorbilidades-19" className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              19 | ¿Padece alguna de las siguientes enfermedades en la actualidad?
            </h2>
            <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
              Si responde «Sí», indique en qué medida dicha afección interfiere en sus actividades diarias habituales.
            </p>
          </div>
        </div>
      </div>

      {/* Lista de comorbilidades con tabla táctil responsiva */}
      <div className="overflow-x-auto mt-3">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b-2 border-[#DDD0BF] bg-[#FAF7F2] text-[#3C2415]">
              <th className="py-2.5 px-3 font-bold">Enfermedad / Condición</th>
              <th className="py-2.5 px-2 text-center font-bold w-28">Padece</th>
              <th className="py-2.5 px-3 text-center font-bold">Si «Sí», ¿cuánto interfiere?</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8DC]">
            {COMORBILIDADES_LISTA.map((cond) => {
              const padeceKey = `P19_${cond.id}`;
              const interKey = `P19_${cond.id}_INT`;
              const padeceValor = respuestas[padeceKey];
              const interValor = respuestas[interKey] ?? 1; // default 1: Nada

              const tiene = padeceValor === 1;

              return (
                <tr key={cond.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                  <td className="py-2.5 px-3 font-medium text-[#2B1D14]">
                    <span className="font-bold text-[#7B4D29] mr-1.5">{cond.id}.</span>
                    {cond.nombre}
                  </td>

                  {/* Selector No / Sí */}
                  <td className="py-2.5 px-2 text-center">
                    <div className="inline-flex rounded-lg border border-[#DDD0BF] p-0.5 bg-[#FAF7F2]">
                      <button
                        type="button"
                        onClick={() => {
                          onSeleccionar(padeceKey, 0);
                          onSeleccionar(interKey, 0);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                          padeceValor === 0
                            ? 'bg-[#3C2415] text-white shadow-xs'
                            : 'text-[#5C4331] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSeleccionar(padeceKey, 1);
                          if (!respuestas[interKey]) {
                            onSeleccionar(interKey, 1); // default Nada
                          }
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                          padeceValor === 1
                            ? 'bg-[#691C32] text-white shadow-xs'
                            : 'text-[#5C4331] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        Sí
                      </button>
                    </div>
                  </td>

                  {/* Nivel de interferencia (Nada / Algo / Mucho) */}
                  <td className="py-2.5 px-3 text-center">
                    {tiene ? (
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                        {[
                          { val: 1, label: 'Nada' },
                          { val: 2, label: 'Algo' },
                          { val: 3, label: 'Mucho' },
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => onSeleccionar(interKey, opt.val)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-all ${
                              interValor === opt.val
                                ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-xs'
                                : 'bg-[#FAF7F2] text-[#5C4331] border-[#DDD0BF] hover:bg-[#EFE8DC]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[#8C7A6B] italic">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
};
