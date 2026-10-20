import React from 'react';
import { Calculator, Send, Calendar, User, Loader2 } from 'lucide-react';

interface Props {
  idPaciente: string;
  idGeriatra: string;
  fecha: string;
  totalRespondidas: number;
  totalPreguntas: number;
  cargando: boolean;
  onPreview: () => void;
  onGuardar: () => void;
}

export const HeaderEvaluacion: React.FC<Props> = ({
  idPaciente,
  idGeriatra,
  fecha,
  totalRespondidas,
  totalPreguntas,
  cargando,
  onPreview,
  onGuardar,
}) => {
  const porcentaje = totalPreguntas > 0 ? Math.round((totalRespondidas / totalPreguntas) * 100) : 0;

  return (
    <header className="mb-6 shadow-sm">
      {/* 1. Pleca Superior Institucional (Café Gobierno / Dorado Arena) */}
      <div className="bg-[#3C2415] text-[#FDFBF7] py-3 px-4 sm:px-6 border-b-[3px] border-[#B38E5D]">
        <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg bg-[#B38E5D] text-[#3C2415] flex items-center justify-center shrink-0 shadow-sm"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="M12 2v20M2 12h20" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white">
                GOBIERNO DE MÉXICO
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide">
                SECRETARÍA DE SALUD · INSTITUTO NACIONAL DE GERIATRÍA (INGER)
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-[#4F321F] border border-[#7B5235] px-3 py-1.5 rounded-md text-xs sm:text-sm">
            <span className="text-[#D6C2A9]">Evaluador:</span>
            <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>
          </div>
        </div>
      </div>

      {/* 2. Sub-cabecera Arena / Título y Acciones */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Valoración Geriátrica Integral · Estándar EC0964
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              Evaluación de Barreras del Entorno y Movilidad
            </h1>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#5C4331] mt-1.5">
              <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md font-semibold text-[#2B1D14]">
                <User className="w-3.5 h-3.5 text-[#7B4D29]" />
                Paciente: <span className="font-extrabold text-[#2B1D14]">{idPaciente || 'P-001'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#5C4331] font-medium">
                <Calendar className="w-3.5 h-3.5" />
                {fecha}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPreview}
              disabled={cargando || totalRespondidas === 0}
              className="tap-target px-4 py-2 bg-[#FDFBF7] hover:bg-[#EFE8DC] border-2 border-[#C4B5A0] hover:border-[#8D5B36] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer shadow-sm"
            >
              <Calculator className="w-4 h-4 text-[#7B4D29]" />
              <span>Calcular Vista Previa</span>
            </button>

            <button
              type="button"
              onClick={onGuardar}
              disabled={cargando || totalRespondidas === 0}
              className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {cargando ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#E5D5C0]" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{cargando ? 'Procesando...' : 'Guardar Evaluación'}</span>
            </button>
          </div>
        </div>

        {/* 3. Barra de Progreso Accesible en Estilo Arena / Café */}
        <div className="max-w-5xl mx-auto mt-4">
          <div className="flex justify-between items-center text-xs text-[#5C4331] mb-1 font-semibold">
            <span>Progreso global del instrumento:</span>
            <span className="font-extrabold text-[#3C2415] tabular-nums">
              {porcentaje}% ({totalRespondidas} de {totalPreguntas} respondidas)
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#DDD0BF] rounded-full overflow-hidden border border-[#CBBCA7]">
            <div
              className="h-full bg-[#3C2415] transition-all duration-300 ease-out"
              style={{ width: `${porcentaje}%` }}
              role="progressbar"
              aria-label="Progreso de respuesta del instrumento EC0964"
              aria-valuenow={porcentaje}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
