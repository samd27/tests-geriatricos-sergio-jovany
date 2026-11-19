import React, { useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
  X,
  Printer,
  History,
  HeartHandshake,
  Shield,
  Home,
  Utensils,
  Bus,
  Zap,
  Baby,
  Briefcase,
  GraduationCap,
  DollarSign,
} from 'lucide-react';
import { AafpPreviewResponseDTO, NivelRiesgoSocial } from '../types/aafp.types';

export interface ResumenModalProps {
  analisis: AafpPreviewResponseDTO;
  tituloModal?: string;
  subtituloModal?: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  observaciones?: string;
  onCerrar: () => void;
  onVerHistorial?: () => void;
}

export const ResumenModal: React.FC<ResumenModalProps> = ({
  analisis,
  tituloModal = 'Evaluación de Necesidades Sociales (AAFP)',
  subtituloModal = 'The EveryONE Project · Determinantes Sociales de la Salud',
  idTest,
  folio,
  numeroEvaluacion,
  idPaciente,
  idGeriatra,
  observaciones,
  onCerrar,
  onVerHistorial,
}) => {
  const { resultado, interpretacion, descripcion } = analisis;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCerrar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCerrar]);

  const getEstiloSemaforo = (nivel: NivelRiesgoSocial) => {
    switch (nivel) {
      case 'SIN_RIESGO':
        return {
          icon: CheckCircle2,
          containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC]',
          badgeCls: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
          titulo: 'Sin necesidades prioritarias detectadas',
        };
      case 'RIESGO_MODERADO':
        return {
          icon: AlertTriangle,
          containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
          badgeCls: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
          titulo: 'Necesidades sociales moderadas detectadas',
        };
      case 'ALTO_RIESGO':
      default:
        return {
          icon: ShieldAlert,
          containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5]',
          badgeCls: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
          titulo: 'Alto riesgo social / Alerta de seguridad',
        };
    }
  };

  const estilo = getEstiloSemaforo(resultado.nivelRiesgo);
  const IconoEstado = estilo.icon;

  const handleImprimir = () => {
    window.print();
  };

  const dimensionesList = [
    { key: 'Vivienda', label: 'Vivienda y habitabilidad', icon: Home },
    { key: 'Alimentos', label: 'Seguridad alimentaria', icon: Utensils },
    { key: 'Transporte', label: 'Acceso a transporte', icon: Bus },
    { key: 'Servicios', label: 'Servicios básicos (luz/gas/agua)', icon: Zap },
    { key: 'Cuidado de Niños', label: 'Cuidado de dependientes / niños', icon: Baby },
    { key: 'Empleo', label: 'Ocupación / Empleo', icon: Briefcase },
    { key: 'Educación', label: 'Nivel educativo (secundaria)', icon: GraduationCap },
    { key: 'Finanzas', label: 'Suficiencia financiera', icon: DollarSign },
    { key: 'Seguridad Personal', label: 'Seguridad personal (HITS)', icon: Shield },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-resumen-titulo"
    >
      <div className="bg-[#FAF7F2] rounded-2xl border-2 border-[#D5C9B8] shadow-2xl max-w-2xl w-full my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Cabecera del Modal */}
        <div className="bg-[#FAF7F2] border-b border-[#DDD0BF] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${estilo.badgeCls}`}>
              <IconoEstado className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="modal-resumen-titulo" className="text-base sm:text-lg font-extrabold text-[#2B1D14] truncate">
                {tituloModal}
              </h2>
              <p className="text-xs text-[#5C4331] font-semibold truncate">
                {subtituloModal}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EFE8DC] transition-colors shrink-0 cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo del Modal */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Tarjeta Principal de Semáforo y Métricas */}
          <div className={`p-4 rounded-xl border-2 ${estilo.containerCls}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider block">
                  Diagnóstico Social Global
                </span>
                <span className="text-xl sm:text-2xl font-black block mt-0.5">
                  {resultado.clasificacionClinica}
                </span>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <span className={`px-3 py-1 rounded-lg text-xs font-extrabold border ${estilo.badgeCls}`}>
                  {resultado.totalNecesidadesSociales} de 9 necesidades
                </span>
              </div>
            </div>

            {/* Sub-tarjetas de métricas: HITS y Asistencia */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-current/20">
              <div className="flex items-center gap-2.5 bg-white/70 rounded-lg p-2.5 border border-current/20">
                <Shield className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-80">
                    Seguridad Personal (HITS)
                  </span>
                  <span className="text-sm font-extrabold block">
                    {resultado.puntuacionHits} / 20 pts{' '}
                    <span className="text-xs font-semibold">
                      ({resultado.puntuacionHits > 10 ? 'Alerta: >10' : 'Normal: ≤10'})
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 bg-white/70 rounded-lg p-2.5 border border-current/20">
                <HeartHandshake className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-80">
                    Deseo de Asistencia
                  </span>
                  <span className="text-sm font-extrabold block">
                    {resultado.deseaAsistencia ? 'Sí, solicita apoyo social' : 'No solicita ayuda'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Descripción Clínica con Formato Destacado */}
          <div className="bg-white rounded-xl p-4 border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
              Interpretación y Semáforo Clínico
            </span>
            <p className="text-sm text-[#2B1D14] leading-relaxed font-medium">
              {descripcion || interpretacion || resultado.descripcionClinica}
            </p>
          </div>

          {/* Desglose de Dimensiones Sociales */}
          <div className="bg-white rounded-xl p-4 border border-[#DDD0BF]">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-2.5">
              Dimensiones Evaluadas
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {dimensionesList.map((dim) => {
                const conNecesidad = Boolean(resultado.necesidadesPorDimension?.[dim.key]);
                const IconoDim = dim.icon;

                return (
                  <div
                    key={dim.key}
                    className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                      conNecesidad
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                        : 'bg-[#FAF7F2] border-[#E8DFD3] text-[#4A382A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <IconoDim className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-bold truncate">{dim.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                        conNecesidad
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#EFE8DC] text-[#6D411F]'
                      }`}
                    >
                      {conNecesidad ? 'Necesidad' : 'Sin alerta'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Observaciones generales si existen */}
          {observaciones && observaciones.trim().length > 0 && (
            <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-[#DDD0BF]">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
                Observaciones Clínicas de la Consulta
              </span>
              <p className="text-xs text-[#2B1D14] leading-relaxed italic">
                "{observaciones}"
              </p>
            </div>
          )}

          {/* Cuadrícula de Metadatos Clínicos (4 Columnas) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#DDD0BF] text-center text-xs">
            <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
              <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Paciente</span>
              <strong className="text-[#2B1D14] font-extrabold">{idPaciente}</strong>
            </div>
            <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
              <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Evaluador</span>
              <strong className="text-[#2B1D14] font-extrabold">{idGeriatra}</strong>
            </div>
            <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
              <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Evaluación</span>
              <strong className="text-[#2B1D14] font-extrabold">
                {numeroEvaluacion ? `Test #${numeroEvaluacion}` : 'Nueva'}
              </strong>
            </div>
            <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
              <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Folio Clínico</span>
              <strong className="text-[#2B1D14] font-extrabold font-mono">
                {folio || (idTest ? `AAFP-${String(idTest).padStart(4, '0')}` : 'En proceso')}
              </strong>
            </div>
          </div>
        </div>

        {/* Pie de Acciones */}
        <div className="bg-[#FAF7F2] border-t border-[#DDD0BF] px-5 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleImprimir}
            className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
          >
            <Printer className="w-4 h-4 text-[#8D5B36]" />
            <span>Imprimir Resumen</span>
          </button>

          <div className="flex items-center gap-2">
            {onVerHistorial && (
              <button
                type="button"
                onClick={onVerHistorial}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
              >
                <History className="w-4 h-4 text-[#8D5B36]" />
                <span className="hidden sm:inline">Ver en Historial</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all shadow-sm cursor-pointer active:scale-[0.98]"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
