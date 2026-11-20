import React from 'react';
import { Calendar, User, History, Wand2, ArrowLeft } from 'lucide-react';

interface Props {
  idPaciente: string;
  idGeriatra: string;
  fecha: string;
  nombrePaciente?: string;
  edadPaciente?: number;
  edad?: number;
  onCambiarEdad?: (edad: number) => void;
  totalRespondidas: number;
  totalPreguntas: number;
  puntuacionActual: number;
  cargando: boolean;
  onVerHistorial?: () => void;
  onAutoLlenar?: () => void;
}

export const HeaderEvaluacion: React.FC<Props> = ({
  idPaciente,
  idGeriatra,
  fecha,
  nombrePaciente,
  edadPaciente,
  cargando,
  onVerHistorial,
  onAutoLlenar,
}) => {
  return (
    <>
      {/* 1. Pleca Superior de Identidad Clínica (Top Bar fija en pantalla) */}
      <div
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
            {/* Lado izquierdo: Botón Menú Principal + Identidad del Sistema */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = '/sesion';
                  }}
                  className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
                  title="Regresar a la selección de instrumentos (Menú principal)"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                  <span>Menú Principal</span>
                </button>

                                        <svg
              viewBox="0 0 256 256"
              className="hidden sm:block w-8 h-8 text-[#FAF7F2] shrink-0"
              fill="currentColor"
              aria-hidden="true"
              title="Ecosistema INGER · Tests Geriátricos"
            >
              <path d="M 128 220 C 88 220 48 186 48 136 C 48 98 72 68 96 46 L 110 62 C 90 80 72 104 72 136 C 72 170 100 196 128 196 Z" />
              <path d="M 128 220 C 168 220 208 186 208 136 C 208 98 184 68 160 46 L 146 62 C 166 80 184 104 184 136 C 184 170 156 196 128 196 Z" />
              <circle cx="128" cy="116" r="24" />
              <path fill="#C8AD8D" d="M 128 44 C 134 56 142 68 142 78 C 142 86 136 92 128 92 C 120 92 114 86 114 78 C 114 68 122 56 128 44 Z" />
            </svg>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs sm:text-sm font-extrabold tracking-wider text-white truncate">
                        SISTEMA DE EVALUACIÓN GERIÁTRICA
                      </span>
                        <span className="text-[10px] sm:text-xs font-semibold text-[#E5D5C0] tracking-wide hidden sm:block truncate">
                          GUÍA DE INSTRUMENTOS DE EVALUACIÓN GERIÁTRICA INTEGRAL
                        </span>
                    </div>
                </div>

                {/* Lado derecho: Paciente y Evaluador */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
                      <User className="w-3.5 h-3.5 text-[#C8AD8D] shrink-0" />
                      <span className="text-[#D6C2A9]">Paciente:</span>
                      <span className="font-extrabold text-white">{idPaciente || 'P-001'}</span>
                      {nombrePaciente && (
                <span className="text-[#E5D5C0] font-semibold border-l border-[#7B5235] pl-1.5 ml-0.5 hidden md:inline truncate max-w-[200px] lg:max-w-[280px]">
                  {nombrePaciente} {edadPaciente ? `(${edadPaciente} a)` : ''}
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra || 'G-DEFAULT'}</span>
            </div>
          </div>
                  </div>
                </div>

                {/* 2. Sub-cabecera Arena / Título y Acciones */}
                <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs">
                  <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                        Valoración Geriátrica Integral · Escala de Braden (INGER · Anexo 17)
                      </span>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                        Escala de Braden (Riesgo de Úlceras por Presión)
                      </h1>
                      {/* Abajo del título: sólo la fecha */}
                      <div className="flex items-center gap-3 text-xs sm:text-sm text-[#5C4331] mt-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-[#5C4331] font-medium">
                          <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                          {fecha}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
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
                          className="tap-target px-3 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                          title="Autocompletar respuestas de prueba para simulación rápida"
                        >
                          <Wand2 className="w-4 h-4 text-[#B38E5D]" />
                          <span className="hidden sm:inline">Auto-llenar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
              );
};
