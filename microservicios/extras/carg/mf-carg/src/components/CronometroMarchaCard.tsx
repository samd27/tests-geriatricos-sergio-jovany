import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, RotateCcw, Timer, AlertTriangle, CheckCircle2 } from 'lucide-react';

export interface CronometroMarchaCardProps {
  tiempoSegundos: number;
  onCambiarTiempo: (tiempo: number) => void;
  nota?: string;
  onCambiarNota?: (nota: string) => void;
}

export const CronometroMarchaCard: React.FC<CronometroMarchaCardProps> = ({
  tiempoSegundos,
  onCambiarTiempo,
  nota = '',
  onCambiarNota,
}) => {
  const [corriendo, setCorriendo] = useState<boolean>(false);
  const [milisegundos, setMilisegundos] = useState<number>(() => Math.round(tiempoSegundos * 1000));
  const inicioRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!corriendo) {
      setMilisegundos(Math.round(tiempoSegundos * 1000));
    }
  }, [tiempoSegundos, corriendo]);

  const iniciarCronometro = () => {
    inicioRef.current = performance.now() - milisegundos;
    setCorriendo(true);

    const tick = () => {
      const actual = performance.now();
      const dif = Math.max(0, actual - inicioRef.current);
      setMilisegundos(dif);
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
  };

  const detenerCronometro = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    setCorriendo(false);
    const seg = Math.round((milisegundos / 1000) * 10) / 10;
    onCambiarTiempo(seg);
  };

  const reiniciarCronometro = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    setCorriendo(false);
    setMilisegundos(0);
    onCambiarTiempo(0);
  };

  const segundosDisplay = (milisegundos / 1000).toFixed(1);
  const respondido = tiempoSegundos > 0;
  const esLenta = tiempoSegundos >= 5.0;

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby="titulo-marcha-21"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs sm:text-sm shrink-0 shadow-sm transition-colors ${
              respondido
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
          >
            21
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              A completar por el proveedor · Desempeño Físico
            </span>
            <h2 id="titulo-marcha-21" className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              21 | Velocidad de marcha: Tiempo para 4 metros (segundos)
            </h2>
            <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
              «Ahora voy a observar cómo camina normalmente. Si utiliza bastón o andadera y la necesita para recorrer una distancia corta, puede utilizarla».
            </p>
          </div>
        </div>
      </div>

      {/* Protocolo de aplicación clínico */}
      <div className="bg-[#FAF7F2] border border-[#DDD0BF] p-3 rounded-xl mb-4 text-xs text-[#5C4331] space-y-1">
        <p className="font-bold text-[#3C2415]">Instrucciones para el evaluador:</p>
        <ul className="list-disc list-inside space-y-0.5 text-[11px] leading-relaxed">
          <li>Pida al paciente colocarse con ambos pies sobre la línea de salida.</li>
          <li>Indique: «Cuando quiera que empiece, diré: "Preparado, ya". Camine a su paso habitual».</li>
          <li>Pulse el cronómetro cuando comience a caminar y deténgalo cuando un pie cruce completamente la línea de 4 metros.</li>
        </ul>
      </div>

      {/* Consola digital del Cronómetro interactivo */}
      <div className="bg-[#FAF7F2] border-2 border-[#C8AD8D] rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#3C2415] text-[#FDFBF7] flex items-center justify-center shadow-inner">
            <Timer className="w-6 h-6 text-[#C8AD8D]" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block">Tiempo Registrado</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] font-mono tabular-nums">
                {segundosDisplay}
              </span>
              <span className="text-sm font-bold text-[#5C4331]">segundos</span>
            </div>
          </div>
        </div>

        {/* Botonera de control del cronómetro */}
        <div className="flex items-center gap-2">
          {!corriendo ? (
            <button
              type="button"
              onClick={iniciarCronometro}
              className="tap-target px-4 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Iniciar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={detenerCronometro}
              className="tap-target px-4 py-2.5 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 animate-pulse"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Detener</span>
            </button>
          )}

          <button
            type="button"
            onClick={reiniciarCronometro}
            disabled={corriendo || milisegundos === 0}
            className="tap-target px-3 py-2.5 bg-[#EFE8DC] hover:bg-[#DFD5C4] text-[#5C4331] border border-[#C4B5A0] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all disabled:opacity-40"
            title="Reiniciar cronómetro"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Entrada manual y badge interpretativo */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#DDD0BF]">
        <div className="flex items-center gap-2">
          <label htmlFor="input-segundos-marcha" className="text-xs font-bold text-[#5C4331]">
            O escriba los segundos directamente:
          </label>
          <input
            id="input-segundos-marcha"
            type="number"
            step="0.1"
            min="0"
            max="60"
            value={tiempoSegundos || ''}
            onChange={(e) => onCambiarTiempo(Math.max(0, parseFloat(e.target.value) || 0))}
            placeholder="Ej. 4.2"
            className="w-24 px-2.5 py-1.5 text-sm font-bold border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] focus:border-[#691C32] outline-none"
          />
        </div>

        {respondido && (
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {esLenta ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF7ED] text-[#9A3412] border border-[#FED7AA]">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Marcha lenta (≥ 5.0s · &lt; 0.8 m/s · Riesgo de fragilidad)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Velocidad de marcha normal (&lt; 5.0s · ≥ 0.8 m/s)</span>
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
