import React, { useState } from 'react';
import { Brain, CheckCircle2, AlertTriangle } from 'lucide-react';

export interface MiniCogCardProps {
  palabrasRecordadas: number | undefined;
  relojPuntos: number | undefined;
  onCambiarPalabras: (valor: number) => void;
  onCambiarReloj: (valor: number) => void;
}

export const MiniCogCard: React.FC<MiniCogCardProps> = ({
  palabrasRecordadas = 0,
  relojPuntos = 0,
  onCambiarPalabras,
  onCambiarReloj,
}) => {
  const [versionSeleccionada, setVersionSeleccionada] = useState<number>(1);

  const versionesPalabras = [
    { num: 1, palabras: ['Plátano', 'Amanecer', 'Silla'] },
    { num: 2, palabras: ['Líder', 'Estación', 'Mesa'] },
    { num: 3, palabras: ['Pueblo', 'Cocina', 'Bebé'] },
  ];

  const puntajeTotal = (palabrasRecordadas ?? 0) + (relojPuntos ?? 0);
  const evaluado = palabrasRecordadas !== undefined && relojPuntos !== undefined;
  const esDeterioro = puntajeTotal <= 2;

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        evaluado ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby="titulo-minicog-22"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs sm:text-sm shrink-0 shadow-sm transition-colors ${
              evaluado
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
          >
            22
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              A completar por el proveedor · Estado Cognitivo
            </span>
            <h2 id="titulo-minicog-22" className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              22 | Mini-Cog: Tamizaje de Memoria y Función Ejecutiva (0 a 5 puntos)
            </h2>
            <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
              Prueba breve estructurada para evaluar memoria episódica a corto plazo y habilidades visoespaciales/ejecutivas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#DDD0BF] text-xs font-bold text-[#3C2415]">
            <Brain className="w-4 h-4 text-[#7B4D29]" />
            <span>Puntaje: {puntajeTotal}/5 pts</span>
          </div>
        </div>
      </div>

      {/* PASO 1: Registro de Tres Palabras */}
      <div className="bg-[#FAF7F2] border border-[#DDD0BF] rounded-xl p-3.5 mb-3 text-xs text-[#5C4331] space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <strong className="text-[#3C2415] text-xs uppercase tracking-wide">
            Paso 1: Registro de tres palabras (Instrucción al paciente)
          </strong>
          {/* Selector de versión */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-[#7B4D29]">Lista de palabras:</span>
            {versionesPalabras.map((v) => (
              <button
                key={v.num}
                type="button"
                onClick={() => setVersionSeleccionada(v.num)}
                className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-all ${
                  versionSeleccionada === v.num
                    ? 'bg-[#3C2415] text-white border-[#3C2415]'
                    : 'bg-white text-[#5C4331] border-[#DDD0BF] hover:bg-[#EFE8DC]'
                }`}
              >
                V{v.num}
              </button>
            ))}
          </div>
        </div>

        <p className="italic text-[11px] leading-relaxed">
          «Por favor, escuche con atención. Voy a decir tres palabras que quiero que me repita ahora y que intente recordar:
          <span className="font-bold not-italic text-[#691C32] ml-1">
            {versionesPalabras.find((v) => v.num === versionSeleccionada)?.palabras.join(', ')}
          </span>. Por favor, repítalas ahora».
        </p>
      </div>

      {/* PASO 2: Dibujar un Reloj (0 o 2 puntos) */}
      <div className="p-3.5 bg-white border border-[#DDD0BF] rounded-xl mb-3 space-y-2">
        <div>
          <strong className="text-[#3C2415] text-xs uppercase tracking-wide block mb-1">
            Paso 2: Dibujar un reloj (Poner manecillas a las 11:10)
          </strong>
          <p className="text-xs text-[#5C4331] leading-relaxed">
            «Ahora dibuje un reloj. Primero ponga todos los números en su lugar y luego marque las manecillas en las 11 y 10 minutos».
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onCambiarReloj(2)}
            className={`tap-target text-left p-3 rounded-xl border-2 transition-all flex items-start gap-2.5 cursor-pointer ${
              relojPuntos === 2
                ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415]'
                : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC]'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                relojPuntos === 2 ? 'border-white bg-[#691C32]' : 'border-[#C4B5A0] bg-white'
              }`}
            >
              {relojPuntos === 2 && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
            </div>
            <div>
              <span className={`text-xs font-bold block ${relojPuntos === 2 ? 'text-white' : 'text-[#2B1D14]'}`}>
                Reloj Normal (2 puntos)
              </span>
              <p className={`text-[11px] mt-0.5 ${relojPuntos === 2 ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
                Todos los números en posición correcta y manecillas indicando con precisión las 11:10
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onCambiarReloj(0)}
            className={`tap-target text-left p-3 rounded-xl border-2 transition-all flex items-start gap-2.5 cursor-pointer ${
              relojPuntos === 0
                ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415]'
                : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC]'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                relojPuntos === 0 ? 'border-white bg-[#691C32]' : 'border-[#C4B5A0] bg-white'
              }`}
            >
              {relojPuntos === 0 && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
            </div>
            <div>
              <span className={`text-xs font-bold block ${relojPuntos === 0 ? 'text-white' : 'text-[#2B1D14]'}`}>
                Reloj Anormal (0 puntos)
              </span>
              <p className={`text-[11px] mt-0.5 ${relojPuntos === 0 ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
                Números faltantes/desordenados, manecillas incorrectas o dibujo incompleto en 3 min
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* PASO 3: Recordar Tres Palabras (0 a 3 puntos) */}
      <div className="p-3.5 bg-white border border-[#DDD0BF] rounded-xl space-y-2">
        <div>
          <strong className="text-[#3C2415] text-xs uppercase tracking-wide block mb-1">
            Paso 3: Recordar tres palabras (1 punto por cada palabra recordada)
          </strong>
          <p className="text-xs text-[#5C4331]">
            «¿Cuáles eran las tres palabras que le pedí que recordara al principio?»:
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {[0, 1, 2, 3].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onCambiarPalabras(num)}
              className={`tap-target text-center p-2.5 rounded-xl border-2 font-bold transition-all cursor-pointer ${
                palabrasRecordadas === num
                  ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415]'
                  : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#2B1D14] hover:bg-[#EFE8DC]'
              }`}
            >
              <span className="block text-sm">{num} {num === 1 ? 'palabra' : 'palabras'}</span>
              <span className={`text-[10px] block mt-0.5 ${palabrasRecordadas === num ? 'text-[#E5D5C0]' : 'text-[#7B4D29]'}`}>
                ({num} pt{num === 1 ? '' : 's'})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Resultado Interpretativo del Mini-Cog */}
      <div className="mt-3 pt-3 border-t border-[#DDD0BF] flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs font-bold text-[#5C4331]">
          Puntaje total Mini-Cog: <span className="text-[#2B1D14] font-extrabold text-sm">{puntajeTotal} / 5 pts</span>
        </span>
        {esDeterioro ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] text-xs font-bold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Puntaje ≤ 2: Sospecha de deterioro cognitivo</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Puntaje 3-5: Tamizaje negativo (sin sospecha evidente)</span>
          </span>
        )}
      </div>
    </article>
  );
};
