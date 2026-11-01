import React from 'react';
import { Send, Calendar, User, Loader2, Wand2, History, ArrowLeft } from 'lucide-react';

interface Props {
  idPaciente: string;
  idGeriatra: string;
  fecha: string;
  totalRespondidas: number;
  totalPreguntas: number;
  totalBarreras?: number;
  cargando: boolean;
  onPreview?: () => void;
  onGuardar?: () => void;
  onAutoLlenar?: () => void;
  onVerHistorial?: () => void;
}

export const HeaderEvaluacion: React.FC<Props> = ({
  idPaciente,
  idGeriatra,
  fecha,
  totalRespondidas,
  totalPreguntas,
  totalBarreras,
  cargando,
  onGuardar,
  onAutoLlenar,
  onVerHistorial,
}) => {
  const todasRespondidas = totalPreguntas > 0 && totalRespondidas === totalPreguntas;
  const porcentaje = totalPreguntas > 0 ? Math.round((totalRespondidas / totalPreguntas) * 100) : 0;

  return (
    <header className="mb-6 shadow-sm">
      {/* 1. Pleca Superior de Identidad Clínica (Correspondiente al Shell) */}
      <div className="bg-[#3C2415] text-[#FDFBF7] py-3 px-4 sm:px-6 border-b-[3px] border-[#B38E5D]">
        <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] flex items-center justify-center shrink-0 shadow-sm"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-[#FAF7F2]">
                <path d="M12 4v16M4 12h16" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white">
                SISTEMA DE EVALUACIÓN GERIÁTRICA
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide">
                GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
              </span>
            </div>
          </div>

                    <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => { window.location.href = '/sesion'; }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
              title="Regresar a la selección de instrumentos"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
              <span>Menú Principal</span>
            </button>

            <div className="inline-flex items-center gap-2 bg-[#4F321F] border border-[#7B5235] px-3 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra || 'G-010'}</span>
            </div>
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
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#5C4331] mt-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md font-semibold text-[#2B1D14]">
                <User className="w-3.5 h-3.5 text-[#7B4D29]" />
                Paciente: <span className="font-extrabold text-[#2B1D14]">{idPaciente || 'P-001'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#5C4331] font-medium">
                <Calendar className="w-3.5 h-3.5" />
                {fecha}
              </span>
              {totalBarreras !== undefined && (
                <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md text-xs font-bold text-[#7B4D29]">
                  Barreras detectadas: <strong className="text-[#2B1D14]">{totalBarreras}</strong>
                </span>
              )}
            </div>
          </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => { window.location.href = '/sesion'; }}
              className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs"
              title="Regresar a la selección de instrumentos (Menú principal)"
            >
              <ArrowLeft className="w-4 h-4 text-[#7B4D29]" />
              <span className="hidden sm:inline">Menú Principal</span>
              <span className="sm:hidden">Menú</span>
            </button>
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                disabled={cargando}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                title="Consultar historial de evaluaciones previas de este paciente"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span className="hidden sm:inline">Historial Paciente</span>
                <span className="sm:hidden">Historial</span>
              </button>
            )}

            {onAutoLlenar && (
              <button
                type="button"
                onClick={onAutoLlenar}
                disabled={cargando}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                title="Llenar todas las preguntas automáticamente para pruebas rápidas"
              >
                <Wand2 className="w-4 h-4 text-[#B38E5D]" />
                <span className="hidden sm:inline">Auto-llenar Test</span>
                <span className="sm:hidden">Auto</span>
              </button>
            )}

            {onGuardar && (
              <button
                type="button"
                onClick={onGuardar}
                disabled={cargando || !todasRespondidas}
                className={`tap-target px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-[0.98] ${
                  !todasRespondidas || cargando
                    ? 'bg-[#8C7A6B] opacity-60 cursor-not-allowed border border-[#6B5A4D] text-[#EFE8DC]'
                    : 'bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white cursor-pointer'
                }`}
                title={
                  !todasRespondidas
                    ? `Debe responder todas las preguntas (${totalRespondidas}/${totalPreguntas}) para guardar`
                    : 'Guardar Evaluación'
                }
              >
                {cargando ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#E5D5C0]" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{cargando ? 'Procesando...' : 'Guardar Evaluación'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. Barra de Progreso Accesible si se especifica onGuardar en el header */}
        {onGuardar && (
          <div className="max-w-5xl mx-auto mt-4">
            <div className="flex justify-between items-center text-xs text-[#5C4331] mb-1 font-semibold flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span>Progreso del instrumento:</span>
                {todasRespondidas ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 rounded-md">
                    ✓ Instrumento completo (Listo para guardar)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 rounded-md">
                    Faltan {totalPreguntas - totalRespondidas} preguntas por responder
                  </span>
                )}
              </div>
              <span className="font-extrabold text-[#3C2415] tabular-nums">
                {porcentaje}% ({totalRespondidas} de {totalPreguntas} respondidas)
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#DDD0BF] rounded-full overflow-hidden border border-[#CBBCA7]">
              <div
                className={`h-full transition-all duration-300 ease-out ${
                  todasRespondidas ? 'bg-[#15803D]' : 'bg-[#3C2415]'
                }`}
                style={{ width: `${porcentaje}%` }}
                role="progressbar"
                aria-label="Progreso de respuesta del instrumento EC0964"
                aria-valuenow={porcentaje}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
