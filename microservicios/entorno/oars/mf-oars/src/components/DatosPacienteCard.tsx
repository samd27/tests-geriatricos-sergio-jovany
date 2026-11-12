import React from 'react';
import { User, Calendar, FileText, Check } from 'lucide-react';

export interface DatosPacienteCardProps {
  idPaciente: string;
  nombre: string;
  edad: number;
  sexo: string;
  fecha: string;
  onCambiarNombre: (nombre: string) => void;
  onCambiarEdad: (edad: number) => void;
  onCambiarSexo: (sexo: string) => void;
  onCambiarFecha: (fecha: string) => void;
  deshabilitado?: boolean;
}

export const DatosPacienteCard: React.FC<DatosPacienteCardProps> = ({
  idPaciente,
  nombre,
  edad,
  sexo,
  fecha,
  onCambiarNombre,
  onCambiarEdad,
  onCambiarSexo,
  onCambiarFecha,
  deshabilitado = false,
}) => {
  return (
    <article className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all shadow-sm mb-5">
      {/* Encabezado de la Sección de Datos Generales */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 mb-4 border-b border-[#EDE6DC]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm">
            <User className="w-4 h-4 text-[#C8AD8D]" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#2B1D14] leading-tight">
              Datos de la Persona Mayor (Información General)
            </h2>
            <p className="text-xs text-[#5C4331] mt-0.5">
              Llene previamente los datos generales que ya se conozcan. Puede modificarlos si es necesario.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2.5 py-1 rounded-md border border-[#C9BBA7]">
            Expediente: {idPaciente || 'P-001'}
          </span>
        </div>
      </div>

      {/* Cuadrícula de Campos Autollenados y Editables */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        {/* Nombre de la persona mayor */}
        <div className="sm:col-span-6">
          <label
            htmlFor="oars-nombre-paciente"
            className="block text-xs font-extrabold uppercase tracking-wider text-[#5C4331] mb-1"
          >
            Nombre Completo
          </label>
          <div className="relative">
            <input
              id="oars-nombre-paciente"
              type="text"
              value={nombre}
              disabled={deshabilitado}
              onChange={(e) => onCambiarNombre(e.target.value)}
              placeholder="Ej. Juan Pérez González"
              className="w-full bg-[#FAF7F2] border border-[#C8AD8D] focus:border-[#7B4D29] focus:bg-white focus:ring-1 focus:ring-[#7B4D29] rounded-lg px-3 py-2 text-sm text-[#2B1D14] font-medium outline-hidden transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
        </div>

        {/* Edad */}
        <div className="sm:col-span-2">
          <label
            htmlFor="oars-edad-paciente"
            className="block text-xs font-extrabold uppercase tracking-wider text-[#5C4331] mb-1"
          >
            Edad (Años)
          </label>
          <input
            id="oars-edad-paciente"
            type="number"
            min={50}
            max={120}
            value={edad || ''}
            disabled={deshabilitado}
            onChange={(e) => onCambiarEdad(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full bg-[#FAF7F2] border border-[#C8AD8D] focus:border-[#7B4D29] focus:bg-white focus:ring-1 focus:ring-[#7B4D29] rounded-lg px-3 py-2 text-sm text-[#2B1D14] font-medium outline-hidden transition-all text-center disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>

        {/* Sexo */}
        <div className="sm:col-span-2">
          <label
            htmlFor="oars-sexo-paciente"
            className="block text-xs font-extrabold uppercase tracking-wider text-[#5C4331] mb-1"
          >
            Sexo
          </label>
          <select
            id="oars-sexo-paciente"
            value={sexo}
            disabled={deshabilitado}
            onChange={(e) => onCambiarSexo(e.target.value)}
            className="w-full bg-[#FAF7F2] border border-[#C8AD8D] focus:border-[#7B4D29] focus:bg-white focus:ring-1 focus:ring-[#7B4D29] rounded-lg px-3 py-2 text-sm text-[#2B1D14] font-medium outline-hidden transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            <option value="Masculino">Masculino</option>
            <option value="Femenino">Femenino</option>
            <option value="Otro">Otro</option>
          </select>
        </div>

        {/* Fecha de Evaluación */}
        <div className="sm:col-span-2">
          <label
            htmlFor="oars-fecha-evaluacion"
            className="block text-xs font-extrabold uppercase tracking-wider text-[#5C4331] mb-1"
          >
            Fecha
          </label>
          <input
            id="oars-fecha-evaluacion"
            type="date"
            value={fecha}
            disabled={deshabilitado}
            onChange={(e) => onCambiarFecha(e.target.value)}
            className="w-full bg-[#FAF7F2] border border-[#C8AD8D] focus:border-[#7B4D29] focus:bg-white focus:ring-1 focus:ring-[#7B4D29] rounded-lg px-2.5 py-2 text-xs sm:text-sm text-[#2B1D14] font-medium outline-hidden transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          />
        </div>
      </div>
    </article>
  );
};

