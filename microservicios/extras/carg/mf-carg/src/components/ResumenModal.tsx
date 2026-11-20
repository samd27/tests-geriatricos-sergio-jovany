import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  X,
  Printer,
  History,
  Activity,
  LucideIcon,
} from 'lucide-react';
import { PreviewResponse, NivelRiesgoCarg } from '../types/carg.types';

export interface EstiloRiesgoModal {
  icon: LucideIcon;
  containerCls: string;
  iconCls: string;
  cardBg: string;
  labelColor: string;
  badgeTexto: string;
}

export interface ResumenModalProps {
  analisis: PreviewResponse;
  tituloModal?: string;
  subtituloModal?: string;
  idOperacion?: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  onCerrar: () => void;
  onVerHistorial?: () => void;
  onNueva?: () => void;
}

const obtenerEstiloCarg = (nivel: NivelRiesgoCarg): EstiloRiesgoModal => {
  switch (nivel) {
    case 'BAJO_RIESGO':
      return {
        icon: CheckCircle2,
        containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        iconCls: 'text-[#16A34A]',
        cardBg: 'bg-[#F0FDF4]/70 border-[#BBF7D0]',
        labelColor: 'text-[#166534]',
        badgeTexto: 'Robusto · Bajo Riesgo de Toxicidad',
      };
    case 'RIESGO_MODERADO':
      return {
        icon: AlertTriangle,
        containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        iconCls: 'text-[#D97706]',
        cardBg: 'bg-[#FFFBEB]/70 border-[#FDE68A]',
        labelColor: 'text-[#92400E]',
        badgeTexto: 'Vulnerable · Riesgo Moderado',
      };
    case 'ALTO_RIESGO':
    default:
      return {
        icon: ShieldAlert,
        containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        iconCls: 'text-[#DC2626]',
        cardBg: 'bg-[#FEF2F2]/70 border-[#FECACA]',
        labelColor: 'text-[#991B1B]',
        badgeTexto: 'Frágil · Alto Riesgo de Toxicidad',
      };
  }
};

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  tituloModal = 'Evaluación Geriátrica Práctica (CARG)',
  subtituloModal = 'ASCO · CARG · SIOG · Estratificación Multidimensional y Toxicidad',
  idOperacion,
  idTest,
  folio,
  numeroEvaluacion,
  idPaciente,
  idGeriatra,
  onCerrar,
  onVerHistorial,
  onNueva,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;
  const estilo = obtenerEstiloCarg(resultado.nivelRiesgo);
  const IconoRiesgo = estilo.icon;

  const handleImprimir = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-resumen"
    >
      <div className="relative w-full max-w-2xl bg-[#FAF7F2] rounded-2xl border-2 border-[#D5C9B8] shadow-2xl overflow-hidden my-auto">
        {/* 1. Cabecera contextual */}
        <div className="flex items-start justify-between p-4 sm:p-5 bg-white border-b border-[#DDD0BF]">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${estilo.containerCls}`}>
              <IconoRiesgo className={`w-6 h-6 ${estilo.iconCls}`} />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                {subtituloModal}
              </span>
              <h2 id="titulo-modal-resumen" className="text-base sm:text-lg font-extrabold text-[#2B1D14]">
                {tituloModal}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="tap-target p-2 text-[#7B5235] hover:text-[#2B1D14] hover:bg-[#F3ECE1] rounded-lg transition-colors cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 max-h-[calc(85vh-130px)] overflow-y-auto">
          {/* 2. Tarjeta principal de puntaje */}
          <div className={`p-4 sm:p-5 rounded-xl border-2 ${estilo.cardBg} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`}>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
                Dominios Geriátricos Comprometidos
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-[#2B1D14] tabular-nums">
                  {resultado.dominiosComprometidos}
                </span>
                <span className="text-sm font-bold text-[#5C4331]">/ 8 dominios evaluados</span>
              </div>
              <p className="text-xs text-[#5C4331] mt-1 font-medium">
                {interpretacion}
              </p>
            </div>
            <div className="self-start sm:self-auto">
              <span className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border ${estilo.containerCls} block text-center`}>
                {estilo.badgeTexto}
              </span>
            </div>
          </div>

          {/* Recomendación clínica */}
          <div className="p-3.5 bg-white border border-[#DDD0BF] rounded-xl text-xs text-[#5C4331] leading-relaxed">
            <strong className="text-[#3C2415] block mb-0.5">Recomendación ASCO / CARG:</strong>
            {descripcion}
          </div>

          {/* 3. Métricas clave CARG */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white border border-[#DDD0BF] p-2.5 rounded-xl text-center">
              <span className="text-[10px] font-bold text-[#7B4D29] block">Caídas (6m)</span>
              <span className="text-base font-extrabold text-[#2B1D14]">{resultado.numCaidas}</span>
            </div>
            <div className="bg-white border border-[#DDD0BF] p-2.5 rounded-xl text-center">
              <span className="text-[10px] font-bold text-[#7B4D29] block">Marcha 4m</span>
              <span className="text-base font-extrabold text-[#2B1D14]">
                {resultado.tiempoMarcha > 0 ? `${resultado.tiempoMarcha}s` : 'N/E'}
              </span>
            </div>
            <div className="bg-white border border-[#DDD0BF] p-2.5 rounded-xl text-center">
              <span className="text-[10px] font-bold text-[#7B4D29] block">Mini-Cog</span>
              <span className="text-base font-extrabold text-[#2B1D14]">{resultado.puntajeMiniCog}/5 pts</span>
            </div>
            <div className="bg-white border border-[#DDD0BF] p-2.5 rounded-xl text-center">
              <span className="text-[10px] font-bold text-[#7B4D29] block">GDS-5 Ánimo</span>
              <span className="text-base font-extrabold text-[#2B1D14]">{resultado.puntajeGds5}/5 pts</span>
            </div>
          </div>

          {/* Alertas clínicas identificadas */}
          {resultado.alertas && resultado.alertas.length > 0 && (
            <div className="p-3.5 bg-white border border-[#DDD0BF] rounded-xl space-y-2">
              <span className="text-xs font-bold text-[#3C2415] flex items-center gap-1.5 uppercase tracking-wide">
                <AlertCircle className="w-4 h-4 text-[#C2410C]" />
                Alertas Clínicas Detectadas ({resultado.alertas.length})
              </span>
              <ul className="space-y-1.5 text-xs text-[#5C4331]">
                {resultado.alertas.map((alerta, i) => (
                  <li key={i} className="flex items-start gap-2 bg-[#FAF7F2] p-2 rounded-lg border border-[#EDE6DC]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C] mt-1.5 shrink-0" />
                    <span>{alerta}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Observaciones clínicas */}
          {resultado.observaciones && (
            <div className="p-3 bg-white border border-[#DDD0BF] rounded-xl text-xs text-[#5C4331]">
              <strong className="text-[#3C2415] block mb-0.5">Observaciones de la consulta:</strong>
              {resultado.observaciones}
            </div>
          )}

          {/* 5. Cuadrícula de metadatos clínicos de 4 columnas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#DDD0BF] text-center text-xs">
            <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
              <span className="text-[10px] text-[#8C7A6B] block">Paciente</span>
              <strong className="text-[#2B1D14] font-mono">{idPaciente}</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
              <span className="text-[10px] text-[#8C7A6B] block">Evaluador</span>
              <strong className="text-[#2B1D14] font-mono">{idGeriatra}</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
              <span className="text-[10px] text-[#8C7A6B] block">Evaluación</span>
              <strong className="text-[#2B1D14]">
                {numeroEvaluacion ? `Test #${numeroEvaluacion}` : 'En curso'}
              </strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-[#EDE6DC]">
              <span className="text-[10px] text-[#8C7A6B] block">Folio Clínico</span>
              <strong className="text-[#2B1D14] font-mono">{folio || 'Por asignar'}</strong>
            </div>
          </div>
        </div>

        {/* 6. Botones de acción institucional */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-[#DDD0BF] flex items-center justify-between gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleImprimir}
            className="tap-target px-3.5 py-2 rounded-xl border border-[#DDD0BF] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#3C2415] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#7B4D29]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                className="tap-target px-3.5 py-2 rounded-xl border border-[#B38E5D] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#3C2415] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <History className="w-4 h-4 text-[#7B4D29]" />
                <span>Ver en Historial</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="tap-target px-5 py-2 rounded-xl bg-[#3C2415] hover:bg-[#4F321F] text-white text-xs font-extrabold transition-all cursor-pointer shadow-sm"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
