import React, { useEffect, useState } from 'react';
import {
  Calendar,
  User,
  History,
  PlusCircle,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  ChevronRight,
  X,
  Printer,
  Shield,
  HeartHandshake,
  Home,
  Utensils,
  Bus,
  Zap,
  Baby,
  Briefcase,
  GraduationCap,
  DollarSign,
} from 'lucide-react';
import { HistorialItemDTO, NivelRiesgoSocial, TestDetalleResponseDTO } from '../types/aafp.types';
import { EvolucionChart, FranjaClinica } from './EvolucionChart';

const FRANJAS_AAFP: FranjaClinica[] = [
  {
    min: 4,
    max: 9,
    etiqueta: 'Alto riesgo social',
    rangoTexto: '4-9 nec.',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
  {
    min: 1,
    max: 3.99,
    etiqueta: 'Riesgo moderado',
    rangoTexto: '1-3 nec.',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 0.99,
    etiqueta: 'Sin riesgo social',
    rangoTexto: '0 nec.',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
];

export interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token?: string;
  nombrePaciente?: string;
  edadPaciente?: number;
  origen?: 'shell' | 'test' | 'modal';
  obtenerHistorial: (idPaciente: string, token?: string) => Promise<HistorialItemDTO[]>;
  obtenerDetalle: (idTest: number, token?: string) => Promise<TestDetalleResponseDTO>;
  onNuevaEvaluacion: () => void;
  onVolver?: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'Evaluador',
  token,
  nombrePaciente,
  edadPaciente,
  origen = 'shell',
  obtenerHistorial,
  obtenerDetalle,
  onNuevaEvaluacion,
  onVolver,
}) => {
  const [historial, setHistorial] = useState<HistorialItemDTO[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [testSeleccionado, setTestSeleccionado] = useState<TestDetalleResponseDTO | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);

  const cargarDatos = async () => {
    setCargando(true);
    setError(null);
    try {
      const items = await obtenerHistorial(idPaciente, token);
      setHistorial(items);
    } catch (err: any) {
      setError(err.message || 'Error al cargar el historial del paciente');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, [idPaciente, token]);

  const handleVerDetalle = async (idTest: number) => {
    setCargandoDetalle(true);
    try {
      const detalle = await obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
    } catch (err: any) {
      alert(err.message || 'Error al obtener detalle del test');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const getEstiloSemaforo = (nivel: NivelRiesgoSocial) => {
    switch (nivel) {
      case 'SIN_RIESGO':
        return {
          icon: CheckCircle2,
          containerCls: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC]',
          badgeCls: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
          titulo: 'Sin necesidades prioritarias detectadas',
          texto: 'Sin necesidades',
        };
      case 'RIESGO_MODERADO':
        return {
          icon: AlertTriangle,
          containerCls: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
          badgeCls: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
          titulo: 'Necesidades sociales moderadas detectadas',
          texto: 'Riesgo Moderado',
        };
      case 'ALTO_RIESGO':
      default:
        return {
          icon: ShieldAlert,
          containerCls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5]',
          badgeCls: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
          titulo: 'Alto riesgo social / Alerta de seguridad',
          texto: 'Alto Riesgo',
        };
    }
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

  const totalEvaluaciones = historial.length;
  const ultimaEvaluacion = historial.length > 0 ? historial[0] : null;

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14]">
      {/* 1. Top Bar fija institucional */}
      <header
        className="sticky top-0 z-40 bg-[#3C2415] text-[#FDFBF7] py-2.5 px-4 sm:px-6 border-b-[3px] border-[#B38E5D] shadow-md transition-all"
        style={{ paddingTop: 'max(0.625rem, calc(0.625rem + env(safe-area-inset-top, 0px)))' }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onVolver ? (
              <button
                type="button"
                onClick={onVolver}
                className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                <span>{origen === 'shell' ? 'Menú' : 'Volver a evaluación'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/sesion';
                }}
                className="tap-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF7F2] bg-[#5A3A25] hover:bg-[#6E482F] border border-[#C8AD8D] transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#C8AD8D]" />
                <span>Menú Principal</span>
              </button>
            )}

            <svg
              viewBox="0 0 256 256"
              className="hidden sm:block w-8 h-8 text-[#FAF7F2] shrink-0"
              fill="currentColor"
              aria-hidden="true"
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

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <User className="w-3.5 h-3.5 text-[#C8AD8D] shrink-0" />
              <span className="text-[#D6C2A9]">Paciente:</span>
              <span className="font-extrabold text-white">{idPaciente}</span>
              {nombrePaciente && (
                <span className="text-[#E5D5C0] font-semibold border-l border-[#7B5235] pl-1.5 ml-0.5 hidden md:inline truncate max-w-[200px]">
                  {nombrePaciente} {edadPaciente ? `(${edadPaciente} a)` : ''}
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#4F321F] border border-[#7B5235] px-2.5 py-1.5 rounded-md text-xs sm:text-sm">
              <span className="text-[#D6C2A9]">Evaluador:</span>
              <span className="font-extrabold text-white">{idGeriatra}</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Sub-cabecera Arena */}
      <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-3.5 px-4 sm:px-6 mb-6 shadow-xs">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] block mb-0.5">
              Registro Longitudinal · Determinantes Sociales de la Salud
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
              Historial Clínico AAFP
            </h1>
            <p className="text-xs text-[#5C4331] font-semibold mt-1">
              Registro cronológico de evaluaciones aplicadas al paciente {idPaciente}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={cargarDatos}
              disabled={cargando}
              className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 text-[#8D5B36] ${cargando ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="tap-target px-4 py-2 bg-[#3C2415] hover:bg-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4 text-[#C8AD8D]" />
              <span>Nueva Evaluación</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Contenido Principal */}
      <main className="max-w-5xl mx-auto px-4 pb-12 sm:px-6">
        {/* 3 Tarjetas de Métricas Resumen */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6" aria-label="Métricas de resumen">
          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
              Total Evaluaciones
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-[#2B1D14] tabular-nums">
                {totalEvaluaciones}
              </span>
              <span className="text-xs text-[#5C4331] font-semibold">registradas</span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
              Última Valoración
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-bold text-[#2B1D14] truncate">
                {ultimaEvaluacion?.fechaCreacion
                  ? new Date(ultimaEvaluacion.fechaCreacion).toLocaleDateString('es-MX', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Sin registros'}
              </span>
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-[#DDD0BF] shadow-xs">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
              Diagnóstico Reciente
            </span>
            {ultimaEvaluacion ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold border ${
                      getEstiloSemaforo(ultimaEvaluacion.nivelRiesgo).badgeCls
                    }`}
                  >
                    {ultimaEvaluacion.clasificacionClinica}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#5C4331] font-semibold">
                  <HeartHandshake className="w-3.5 h-3.5 text-[#8D5B36]" />
                  <span>
                    {ultimaEvaluacion.deseaAsistencia ? 'Solicita apoyo social' : 'No solicita ayuda'}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#7A6B5D]">N/A</span>
            )}
          </div>
        </section>

        {!cargando && !error && historial.length > 0 && (
          <EvolucionChart
            puntos={historial.map((h) => ({
              idTest: h.idTest,
              numeroEvaluacion: h.numeroEvaluacion,
              folio: h.folio,
              fechaCreacion: h.fechaCreacion,
              puntuacionTotal: h.totalNecesidadesSociales,
              categoriaKey: h.nivelRiesgo,
              categoriaTexto: h.clasificacionClinica || getEstiloSemaforo(h.nivelRiesgo).texto,
            }))}
            titulo="Evolución de Necesidades Sociales (AAFP)"
            minPuntos={0}
            maxPuntos={9}
            unidadPuntos="nec."
            mayorPuntajeEsMejor={false}
            franjas={FRANJAS_AAFP}
            umbralesCorte={[1, 4]}
            cargandoDetalle={cargandoDetalle}
            onSelectTest={handleVerDetalle}
          />
        )}

        {/* Lista de Evaluaciones Históricas */}
        {cargando ? (
          <div className="text-center py-12 bg-white rounded-xl border border-[#DDD0BF]">
            <RotateCw className="w-6 h-6 animate-spin text-[#8D5B36] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#5C4331]">Cargando historial del paciente...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-[#FEF2F2] rounded-xl border border-[#FECACA] text-[#991B1B] text-sm font-semibold">
            {error}
          </div>
        ) : historial.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-[#DDD0BF]">
            <History className="w-10 h-10 text-[#C4B5A0] mx-auto mb-2" />
            <h3 className="text-base font-bold text-[#2B1D14]">Sin evaluaciones previas</h3>
            <p className="text-xs text-[#5C4331] mt-1 max-w-sm mx-auto">
              El paciente {idPaciente} aún no cuenta con evaluaciones registradas de Necesidades Sociales (AAFP).
            </p>
            <button
              type="button"
              onClick={onNuevaEvaluacion}
              className="mt-4 px-4 py-2 bg-[#3C2415] hover:bg-[#2B1D14] text-white rounded-lg text-xs font-bold transition-all shadow-xs"
            >
              Iniciar Primera Evaluación
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {historial.map((item) => {
              const estiloItem = getEstiloSemaforo(item.nivelRiesgo);
              const IconoBadge = estiloItem.icon;
              const fechaFmt = new Date(item.fechaCreacion).toLocaleDateString('es-MX', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={item.idTest}
                  onClick={() => handleVerDetalle(item.idTest)}
                  className="p-4 bg-white rounded-xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#DDD0BF] flex items-center justify-center shrink-0 font-mono font-bold text-xs text-[#3C2415] group-hover:bg-[#3C2415] group-hover:text-white transition-colors">
                      #{item.numeroEvaluacion || 1}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold text-[#7B4D29] bg-[#EFE8DC] px-2 py-0.5 rounded border border-[#DDD0BF]">
                          {item.folio || `AAFP-${String(item.idTest).padStart(4, '0')}`}
                        </span>
                        <span className="text-xs font-semibold text-[#5C4331]">
                          {fechaFmt}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-extrabold text-[#2B1D14] mt-0.5 truncate">
                        {item.clasificacionClinica}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <div className="text-right space-y-1">
                      <div className="flex items-center gap-1.5 justify-end flex-wrap">
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold border flex items-center gap-1 ${estiloItem.badgeCls}`}>
                          <IconoBadge className="w-3 h-3" />
                          <span>{estiloItem.texto}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-xs font-extrabold border flex items-center gap-1 ${
                            item.deseaAsistencia
                              ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                              : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                          }`}
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span>{item.deseaAsistencia ? 'Solicita ayuda' : 'Sin asistencia'}</span>
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-[#5C4331] block">
                        {item.totalNecesidadesSociales} de 9 nec. · HITS: {item.puntuacionHits}/20 pts
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#C4B5A0] group-hover:text-[#3C2415] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Detalle Completo de Evaluación Histórica (Consistente con ResumenModal) */}
      {testSeleccionado && (() => {
        const estiloDetalle = getEstiloSemaforo(testSeleccionado.nivelRiesgo);
        const IconoDetalle = estiloDetalle.icon;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-detalle-titulo"
          >
            <div className="bg-[#FAF7F2] rounded-2xl border-2 border-[#D5C9B8] shadow-2xl max-w-2xl w-full my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Cabecera del Modal */}
              <div className="bg-[#FAF7F2] border-b border-[#DDD0BF] px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${estiloDetalle.badgeCls}`}>
                    <IconoDetalle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 id="modal-detalle-titulo" className="text-base sm:text-lg font-extrabold text-[#2B1D14] truncate">
                      Detalle de Evaluación AAFP #{testSeleccionado.numeroEvaluacion || 1}
                    </h3>
                    <p className="text-xs text-[#5C4331] font-semibold truncate">
                      Folio: {testSeleccionado.folio || `AAFP-${String(testSeleccionado.idTest).padStart(4, '0')}`} · {new Date(testSeleccionado.fechaCreacion).toLocaleString('es-MX')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTestSeleccionado(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#EFE8DC] transition-colors shrink-0 cursor-pointer"
                  aria-label="Cerrar modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cuerpo del Modal */}
              <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Tarjeta Principal de Semáforo y Métricas (Diagnóstico Social Global) */}
                <div className={`p-4 rounded-xl border-2 ${estiloDetalle.containerCls}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider block">
                        Diagnóstico Social Global
                      </span>
                      <span className="text-xl sm:text-2xl font-black block mt-0.5">
                        {testSeleccionado.clasificacionClinica}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      <span className={`px-3 py-1 rounded-lg text-xs font-extrabold border ${estiloDetalle.badgeCls}`}>
                        {testSeleccionado.totalNecesidadesSociales} de 9 necesidades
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
                          {testSeleccionado.puntuacionHits} / 20 pts{' '}
                          <span className="text-xs font-semibold">
                            ({testSeleccionado.puntuacionHits > 10 ? 'Alerta: >10' : 'Normal: ≤10'})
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
                          {testSeleccionado.deseaAsistencia ? 'Sí, solicita apoyo social' : 'No solicita ayuda'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interpretación y Semáforo Clínico */}
                {testSeleccionado.descripcionClinica && (
                  <div className="bg-white rounded-xl p-4 border border-[#DDD0BF] shadow-xs">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
                      Interpretación y Semáforo Clínico
                    </span>
                    <p className="text-sm text-[#2B1D14] leading-relaxed font-medium">
                      {testSeleccionado.descripcionClinica}
                    </p>
                  </div>
                )}

                {/* Desglose de Dimensiones Sociales */}
                <div className="bg-white rounded-xl p-4 border border-[#DDD0BF]">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-2.5">
                    Dimensiones Evaluadas
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {dimensionesList.map((dim) => {
                      const conNecesidad = Boolean(testSeleccionado.necesidadesPorDimension?.[dim.key]);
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
                {testSeleccionado.observaciones && testSeleccionado.observaciones.trim().length > 0 && (
                  <div className="bg-[#FAF7F2] rounded-xl p-3.5 border border-[#DDD0BF]">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] block mb-1">
                      Observaciones Clínicas de la Consulta
                    </span>
                    <p className="text-xs text-[#2B1D14] leading-relaxed italic">
                      "{testSeleccionado.observaciones}"
                    </p>
                  </div>
                )}

                {/* Cuadrícula de Metadatos Clínicos (4 Columnas) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#DDD0BF] text-center text-xs">
                  <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
                    <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Paciente</span>
                    <strong className="text-[#2B1D14] font-extrabold">{testSeleccionado.idPaciente || idPaciente}</strong>
                  </div>
                  <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
                    <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Evaluador</span>
                    <strong className="text-[#2B1D14] font-extrabold">{testSeleccionado.idGeriatra || idGeriatra}</strong>
                  </div>
                  <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
                    <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Evaluación</span>
                    <strong className="text-[#2B1D14] font-extrabold">
                      Test #{testSeleccionado.numeroEvaluacion || 1}
                    </strong>
                  </div>
                  <div className="bg-[#FAF7F2] p-2 rounded-lg border border-[#DDD0BF]">
                    <span className="text-[10px] text-[#7B4D29] font-bold block uppercase">Folio Clínico</span>
                    <strong className="text-[#2B1D14] font-extrabold font-mono">
                      {testSeleccionado.folio || `AAFP-${String(testSeleccionado.idTest).padStart(4, '0')}`}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Pie de Acciones */}
              <div className="bg-[#FAF7F2] border-t border-[#DDD0BF] px-5 py-3.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-[0.98]"
                >
                  <Printer className="w-4 h-4 text-[#8D5B36]" />
                  <span>Imprimir Resumen</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTestSeleccionado(null)}
                  className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#2B1D14] text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all shadow-sm cursor-pointer active:scale-[0.98]"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
