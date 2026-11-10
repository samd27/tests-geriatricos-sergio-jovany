import React from 'react';
import { PreviewResponse } from '../types/maltrato.types';
import {
  CheckCircle2,
  AlertTriangle,
  X,
  Printer,
  History,
  ShieldAlert,
  ShieldCheck,
  HeartHandshake,
} from 'lucide-react';

interface ResumenModalProps {
  analisis: PreviewResponse;
  idPaciente: string;
  idGeriatra: string;
  idTest?: number | null;
  onClose?: () => void;
  onCerrar?: () => void;
  onVerHistorial?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  idPaciente,
  idGeriatra,
  idTest,
  onClose,
  onCerrar,
  onVerHistorial,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;
  const esPositivo = resultado.maltratoDetectado;

  const handleCerrar = () => {
    if (onClose) onClose();
    if (onCerrar) onCerrar();
  };

  const estilo = esPositivo
    ? {
      icon: AlertTriangle,
      containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
      iconCls: 'text-[#DC2626]',
      badgeBg: 'bg-[#DC2626] text-white',
      titulo: 'Presencia de Probable Maltrato',
    }
    : {
      icon: CheckCircle2,
      containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
      iconCls: 'text-[#15803D]',
      badgeBg: 'bg-[#15803D] text-white',
      titulo: 'Ausencia de Sospecha de Maltrato',
    };

  const IconoAlerta = estilo.icon;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleCerrar();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      onClick={handleBackdropClick}
    >
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 border-b border-[#DDD3C4] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5A3A25] text-white flex items-center justify-center shrink-0">
              {esPositivo ? <ShieldAlert className="w-5 h-5 text-[#FCA5A5]" /> : <ShieldCheck className="w-5 h-5 text-[#86EFAC]" />}
            </div>
            <div>
              <h2 id="modal-titulo" className="text-base sm:text-lg font-extrabold text-[#2B1D14]">
                Reporte de Evaluación Geriátrica de Maltrato
              </h2>
              <span className="text-xs text-[#7B4D29] font-medium">
                Paciente: <strong>{idPaciente}</strong> · Evaluador: <strong>{idGeriatra}</strong> {idTest ? `· Folio #${idTest}` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCerrar}
            className="p-1.5 text-[#7B4D29] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg transition-colors cursor-pointer"
            aria-label="Cerrar reporte"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo Desplazable del Reporte */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Tarjeta de Diagnóstico / Puntuación */}
          <div className={`p-4 sm:p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${estilo.containerCls}`}>
            <div className="flex items-start gap-3">
              <IconoAlerta className={`w-8 h-8 shrink-0 mt-0.5 ${estilo.iconCls}`} />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block">
                  {esPositivo ? 'Alerta Clínica INGER' : 'Tamizaje Negativo'}
                </span>
                <strong className="text-lg sm:text-xl font-extrabold block">
                  {interpretacion}
                </strong>
                <span className="text-xs font-semibold opacity-90 mt-0.5 block">
                  {resultado.totalPositivos} de 22 reactivos afirmativos
                </span>
              </div>
            </div>

            <div className="text-right sm:text-center self-end sm:self-auto bg-white/70 px-4 py-2 rounded-xl border border-current">
              <span className="text-[10px] font-bold uppercase block tracking-wider">Total Positivos</span>
              <span className="text-2xl font-black">{resultado.totalPositivos} <span className="text-sm font-semibold text-gray-500">/ 22</span></span>
            </div>
          </div>

          {/* Desglose por Dominios Clínicos */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-2.5">
              Estado por Dominios de Maltrato
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className={`p-3 rounded-xl border flex items-center justify-between ${resultado.maltratoFisico ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
                <span className="text-xs font-bold">1. Maltrato Físico (Ítems 1-5)</span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${resultado.maltratoFisico ? 'bg-[#DC2626] text-white' : 'bg-[#15803D] text-white'}`}>
                  {resultado.maltratoFisico ? 'Detectado' : 'Sin reporte'}
                </span>
              </div>

              <div className={`p-3 rounded-xl border flex items-center justify-between ${resultado.maltratoPsicologico ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
                <span className="text-xs font-bold">2. Maltrato Psicológico (Ítems 6-11)</span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${resultado.maltratoPsicologico ? 'bg-[#DC2626] text-white' : 'bg-[#15803D] text-white'}`}>
                  {resultado.maltratoPsicologico ? 'Detectado' : 'Sin reporte'}
                </span>
              </div>

              <div className={`p-3 rounded-xl border flex items-center justify-between ${resultado.maltratoNegligencia ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
                <span className="text-xs font-bold">3. Negligencia (Ítems 12-15)</span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${resultado.maltratoNegligencia ? 'bg-[#DC2626] text-white' : 'bg-[#15803D] text-white'}`}>
                  {resultado.maltratoNegligencia ? 'Detectado' : 'Sin reporte'}
                </span>
              </div>

              <div className={`p-3 rounded-xl border flex items-center justify-between ${resultado.maltratoEconomico ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
                <span className="text-xs font-bold">4. Económico / Financiero (Ítems 16-20)</span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${resultado.maltratoEconomico ? 'bg-[#DC2626] text-white' : 'bg-[#15803D] text-white'}`}>
                  {resultado.maltratoEconomico ? 'Detectado' : 'Sin reporte'}
                </span>
              </div>

              <div className={`p-3 rounded-xl border flex items-center justify-between sm:col-span-2 ${resultado.maltratoSexual ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
                <span className="text-xs font-bold">5. Maltrato Sexual (Ítems 21-22)</span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${resultado.maltratoSexual ? 'bg-[#DC2626] text-white' : 'bg-[#15803D] text-white'}`}>
                  {resultado.maltratoSexual ? 'Detectado' : 'Sin reporte'}
                </span>
              </div>
            </div>
          </div>

          {/* Interpretación Clínica Detallada */}
          <div className="bg-white p-4 rounded-xl border border-[#DDD0BF]">
            <h3 className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider mb-1">
              Descripción e Interpretación Clínica
            </h3>
            <p className="text-xs sm:text-sm text-[#2B1D14] leading-relaxed">
              {descripcion}
            </p>
          </div>

          {/* Recomendaciones Institucionales */}
          {resultado.recomendaciones && resultado.recomendaciones.length > 0 && (
            <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#DDD0BF]">
              <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-[#5A3A25] uppercase tracking-wider">
                <HeartHandshake className="w-4 h-4 text-[#7B4D29]" />
                <span>Pautas de Actuación y Derivación Interdisciplinaria</span>
              </div>
              <ul className="space-y-1.5">
                {resultado.recomendaciones.map((rec, i) => (
                  <li key={i} className="text-xs text-[#2B1D14] flex items-start gap-2">
                    <span className="text-[#B38E5D] font-bold">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Botonera Inferior de Acciones */}
        <div className="p-4 sm:p-5 border-t border-[#DDD3C4] bg-white flex items-center justify-between gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Reporte</span>
          </button>

          <div className="flex items-center gap-2">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#DDD0BF] text-[#2B1D14] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span>Ver Historial</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCerrar}
              className="tap-target px-4 py-2 bg-[#5A3A25] hover:bg-[#6E482F] text-white rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm active:scale-[0.98]"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

