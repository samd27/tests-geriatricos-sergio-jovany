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
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Home,
  Bus,
  Footprints,
  Activity,
  Users,
  X,
  FileText
} from 'lucide-react';
import { BarrerasApiService } from '../services/barrerasService';
import { HistorialItem, TestDetalleResponse } from '../types/barreras.types';
import { CATALOGO_DIMENSIONES, esPreguntaConBarrera } from '../data/catalogoPreguntas';

interface HistorialViewProps {
  idPaciente: string;
  idGeriatra?: string;
  token: string;
  onNuevaEvaluacion: () => void;
}

export const HistorialView: React.FC<HistorialViewProps> = ({
  idPaciente,
  idGeriatra = 'G-010',
  token,
  onNuevaEvaluacion,
}) => {
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [testSeleccionado, setTestSeleccionado] = useState<TestDetalleResponse | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [detallesMap, setDetallesMap] = useState<Record<number, TestDetalleResponse>>({});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && testSeleccionado) {
        setTestSeleccionado(null);
      }
    };
    if (testSeleccionado) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [testSeleccionado]);

  const cargarHistorial = async () => {
    try {
      setCargando(true);
      setError(null);
      const data = await BarrerasApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
      if (data && data.length > 0) {
        Promise.allSettled(
          data.slice(0, 15).map((item) => BarrerasApiService.obtenerDetalle(item.idTest, token))
        ).then((results) => {
          const map: Record<number, TestDetalleResponse> = {};
          results.forEach((res) => {
            if (res.status === 'fulfilled' && res.value) {
              map[res.value.idTest] = res.value;
            }
          });
          setDetallesMap((prev) => ({ ...prev, ...map }));
        });
      }
    } catch (err: any) {
      console.error('Error al cargar historial:', err);
      setError(err.message || 'No se pudo cargar el historial del paciente');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarHistorial();
  }, [idPaciente, token]);

  const abrirDetalle = async (idTest: number) => {
    try {
      setCargandoDetalle(true);
      const detalle = await BarrerasApiService.obtenerDetalle(idTest, token);
      setTestSeleccionado(detalle);
    } catch (err: any) {
      alert(err.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  const getBadgeInterpretacion = (interpretacion: string) => {
    const lower = (interpretacion || '').toLowerCase();
    if (lower.includes('alto') || lower.includes('significativas') || lower.includes('severo')) {
      return {
        clase: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
        icono: AlertTriangle,
      };
    }
    if (lower.includes('moderado') || lower.includes('riesgo') || lower.includes('presencia')) {
      return {
        clase: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]',
        icono: ShieldAlert,
      };
    }
    return {
      clase: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
      icono: ShieldCheck,
    };
  };

  const tienePresenciaBarreras = (item: HistorialItem) => {
    return (
      Boolean(item.barrerasMovilidadDomicilio) ||
      Boolean(item.barrerasMovilidadExterior) ||
      Boolean(item.barrerasMovilidadTransporte) ||
      item.barrerasActividadFisica === 'PRESENCIA' ||
      item.barrerasDispositivosAuxiliares === 'PRESENCIA' ||
      (item.interpretacion || '').toLowerCase().includes('presencia')
    );
  };

  const getIconoDimension = (dimId: string) => {
    switch (dimId) {
      case 'domicilio':
        return Home;
      case 'exterior':
        return Footprints;
      case 'actividad_fisica':
        return Activity;
      case 'social':
        return Users;
      case 'transporte':
        return Bus;
      case 'auxiliares':
        return ShieldAlert;
      default:
        return FileText;
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col justify-between">
      <div>
        {/* 1. Pleca Superior de Identidad Institucional (Café oscuro con filo oro) */}
        <header className="mb-6 shadow-sm">
          <div className="bg-[#3C2415] text-[#FDFBF7] py-3 px-4 sm:px-6 border-b-[3px] border-[#B38E5D]">
            <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D] flex items-center justify-center shrink-0 shadow-sm"
                  aria-hidden="true"
                >
                  <History className="w-5 h-5 text-[#FAF7F2]" />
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

              <div className="inline-flex items-center gap-2 bg-[#4F321F] border border-[#7B5235] px-3 py-1.5 rounded-md text-xs sm:text-sm">
                <span className="text-[#D6C2A9]">Evaluador Clínico:</span>
                <span className="font-extrabold text-white">{idGeriatra}</span>
              </div>
            </div>
          </div>

          {/* 2. Sub-cabecera Arena / Título de Historial y Acciones */}
          <div className="bg-[#EDE6DC] border-b border-[#DDD3C4] py-4 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <button
                    type="button"
                    onClick={() => (window.location.href = '/sesion')}
                    className="tap-target inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-md text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-[0.98]"
                    title="Regresar al panel de selección de escalas clínicas"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#7B4D29]" />
                    <span>Volver a Sesión</span>
                  </button>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] bg-[#E5D8C7] px-2.5 py-0.5 rounded-md border border-[#D5C9B8]">
                    Estándar EC0964
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14] tracking-tight">
                  Historial Clínico de Barreras del Entorno
                </h1>

                <div className="flex items-center gap-3 text-xs sm:text-sm text-[#5C4331] mt-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#D5C9B8] px-2.5 py-1 rounded-md font-semibold text-[#2B1D14]">
                    <User className="w-3.5 h-3.5 text-[#7B4D29]" />
                    Paciente: <span className="font-extrabold text-[#2B1D14]">{idPaciente}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#5C4331] font-medium">
                    <FileText className="w-3.5 h-3.5 text-[#7B4D29]" />
                    Evaluaciones registradas: <strong className="text-[#3C2415]">{historial.length}</strong>
                  </span>
                </div>
              </div>

              {/* Botones de Cabecera */}
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={cargarHistorial}
                  disabled={cargando}
                  className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
                  title="Recargar el historial de evaluaciones desde el servidor"
                >
                  <RotateCw className={`w-4 h-4 text-[#7B4D29] ${cargando ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Actualizar</span>
                </button>

                <button
                  type="button"
                  onClick={onNuevaEvaluacion}
                  className="tap-target px-5 py-2 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
                  title="Iniciar un nuevo formulario de evaluación para este paciente"
                >
                  <PlusCircle className="w-4 h-4 text-[#E5D5C0]" />
                  <span>Nueva Evaluación</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Contenido Principal */}
        <main className="max-w-5xl mx-auto px-4 sm:px-6">
          {/* Métricas Resumen */}
          {!cargando && !error && historial.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Total Evaluaciones
                </span>
                <p className="text-3xl font-extrabold text-[#2B1D14] mt-1 tabular-nums">
                  {historial.length}
                </p>
                <span className="text-xs text-[#6A5648] mt-0.5 block">
                  Registros en el expediente
                </span>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Última Valoración
                </span>
                <div className="flex items-center gap-2 mt-1.5">
                  <Calendar className="w-4 h-4 text-[#7B4D29] shrink-0" aria-hidden="true" />
                  <p className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    {historial[0]?.fechaCreacion || 'Sin registros'}
                  </p>
                </div>
                <span className="text-xs text-[#6A5648] mt-0.5 block">
                  Evaluación más reciente
                </span>
              </div>

              <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 shadow-sm">
                <span className="text-[11px] font-extrabold text-[#7B4D29] uppercase tracking-wider block">
                  Diagnóstico Reciente
                </span>
                <div className="mt-1">
                  {(() => {
                    const badge = getBadgeInterpretacion(historial[0]?.interpretacion || '');
                    const IconoBadge = badge.icono;
                    return (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                        <IconoBadge className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate max-w-[200px]" title={historial[0]?.interpretacion}>
                          {historial[0]?.interpretacion || 'Sin diagnóstico'}
                        </span>
                      </span>
                    );
                  })()}
                </div>
                <span className="text-xs text-[#6A5648] mt-1 block">
                  Nivel de barreras detectado
                </span>
              </div>
            </div>
          )}

          {/* Estado de Carga */}
          {cargando && (
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-12 text-center shadow-sm">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#3C2415] border-t-transparent mb-3" />
              <p className="text-sm font-bold text-[#3C2415]">Consultando expediente clínico...</p>
              <p className="text-xs text-[#6A5648] mt-1">Recuperando registros del paciente {idPaciente}</p>
            </div>
          )}

          {/* Estado de Error */}
          {!cargando && error && (
            <div className="bg-[#FEF2F2] border-2 border-[#FCA5A5] rounded-xl p-6 text-center shadow-sm">
              <AlertTriangle className="w-8 h-8 text-[#991B1B] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#991B1B] mb-1">No se pudo cargar el historial</p>
              <p className="text-xs text-[#7F1D1D] max-w-md mx-auto mb-4">{error}</p>
              <button
                type="button"
                onClick={cargarHistorial}
                className="tap-target px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-lg text-xs font-bold shadow-sm transition active:scale-[0.98]"
              >
                Reintentar Consulta
              </button>
            </div>
          )}

          {/* Estado Vacío: Sin Evaluaciones */}
          {!cargando && !error && historial.length === 0 && (
            <div className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-12 text-center shadow-sm">
              <div className="w-16 h-16 bg-[#EDE6DC] text-[#3C2415] border-2 border-[#C9BBA7] rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-[#7B4D29]" />
              </div>
              <h2 className="text-lg font-extrabold text-[#2B1D14] mb-1">
                No hay evaluaciones registradas
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4331] max-w-md mx-auto mb-6">
                El paciente <strong className="text-[#2B1D14]">{idPaciente}</strong> no tiene historial previo en el instrumento de Barreras del Entorno y Movilidad.
              </p>
              <button
                type="button"
                onClick={onNuevaEvaluacion}
                className="tap-target inline-flex items-center gap-2 px-6 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white rounded-lg font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#E5D5C0]" />
                <span>Iniciar Primera Evaluación</span>
              </button>
            </div>
          )}

          {/* Listado de Evaluaciones Guardadas */}
          {!cargando && !error && historial.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#7B4D29]">
                  Registros Históricos ({historial.length})
                </h2>
                <span className="text-xs text-[#6A5648] font-medium">
                  Ordenado del más reciente al más antiguo
                </span>
              </div>

              {historial.map((item) => {
                const hayBarreras = tienePresenciaBarreras(item);
                const badge = getBadgeInterpretacion(
                  hayBarreras ? 'presencia' : 'ausencia'
                );
                const IconoBadge = badge.icono;

                return (
                  <div
                    key={item.idTest}
                    className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-4 sm:p-5 shadow-sm transition-all hover:border-[#8D5B36] hover:shadow-md"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Información Principal: Test, Fecha y Estado de Barreras */}
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-xs font-bold bg-[#EDE6DC] text-[#3C2415] px-2.5 py-1 rounded-md border border-[#C9BBA7]">
                          Test #{item.idTest}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B1D14] bg-white border border-[#D5C9B8] px-2.5 py-1 rounded-md">
                          <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" aria-hidden="true" />
                          {item.fechaCreacion}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                          <IconoBadge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {hayBarreras ? 'Presencia de barreras' : 'Sin presencia de barreras'}
                        </span>
                      </div>

                      {/* Botón Acción Ver Detalle */}
                      <div className="shrink-0 flex items-center">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(item.idTest)}
                          disabled={cargandoDetalle}
                          className="tap-target w-full sm:w-auto px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                          title={`Consultar desglose completo del test #${item.idTest}`}
                        >
                          <span>Ver Detalle Completo</span>
                          <ChevronRight className="w-4 h-4 text-[#7B4D29]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* 3. Pie de Plataforma Institucional Idéntico al Formulario */}
      <footer className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
          <div>
            <strong className="text-[#2B1D14]">Plataforma de Valoración Geriátrica Integral</strong>
            <p className="text-[11px] text-[#6A5648] mt-0.5">
              Alineada a los criterios y metodologías de la Guía de Instrumentos de Evaluación Geriátrica Integral.
            </p>
          </div>
          <div>
            <span>
              Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong>
            </span>
          </div>
        </div>
      </footer>

      {/* Modal de Detalle Completo (Estilo Institucional ResumenModal) */}
      {testSeleccionado && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-historial-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setTestSeleccionado(null);
            }
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#2B1D14]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
        >
          <div className="bg-[#FAF7F2] rounded-2xl shadow-2xl border border-[#DDD0BF] max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Cabecera del Modal (Mismo diseño institucional que Resultado Clínico Preliminar) */}
            <div className="p-4 sm:p-5 border-b border-[#DDD0BF] flex items-center justify-between gap-3 bg-[#FAF7F2] sticky top-0 z-10">
              <div className="flex items-center gap-3 min-w-0 pr-1">
                <div className="p-2.5 rounded-xl border border-[#D5C9B8] bg-[#EDE6DC] text-[#7B4D29] flex items-center justify-center shadow-xs shrink-0">
                  <FileText className="w-5 h-5 text-[#7B4D29]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 id="modal-historial-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14] tracking-tight leading-snug break-words">
                    Detalle de Evaluación #{testSeleccionado.idTest}
                  </h3>
                  <p className="text-xs text-[#6A5648] leading-normal break-words">
                    Paciente: <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.idPaciente}</strong> • Fecha:{' '}
                    <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.fechaCreacion}</strong>
                    {testSeleccionado.idGeriatra && (
                      <span> • Evaluador: <strong className="font-semibold text-[#2B1D14]">{testSeleccionado.idGeriatra}</strong></span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                aria-label="Cerrar modal de detalle"
                className="tap-target p-2 text-[#6A5648] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg cursor-pointer transition-colors flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
              {/* Desglose Organizado por Áreas Clínicas */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1 border-b border-[#DDD0BF]">
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#7B4D29] uppercase tracking-wider">
                    Desglose de Preguntas por Área (EC0964)
                  </h4>
                  <span className="text-xs text-[#6A5648] font-medium">
                    {testSeleccionado.respuestas?.length || 0} reactivos evaluados
                  </span>
                </div>

                {CATALOGO_DIMENSIONES.map((dim) => {
                  const respuestasArea = (testSeleccionado.respuestas || []).filter((r) =>
                    dim.preguntas.some((p) => p.id === r.seccion)
                  );

                  if (respuestasArea.length === 0) return null;

                  const totalPreguntasArea = respuestasArea.length;
                  const barrerasArea = respuestasArea.filter((r) =>
                    esPreguntaConBarrera(r.seccion, r.valor)
                  ).length;
                  const DimIcon = getIconoDimension(dim.id);

                  return (
                    <div
                      key={dim.id}
                      className="bg-white rounded-xl border-2 border-[#DDD0BF] overflow-hidden shadow-xs"
                    >
                      {/* Cabecera del Área con Recuento (ej. 3/5) */}
                      <div className="bg-[#FAF7F2] px-4 py-3 border-b-2 border-[#DDD0BF] flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#EFE8DC] border border-[#D5C9B8] flex items-center justify-center shrink-0">
                            <DimIcon className="w-4 h-4 text-[#7B4D29]" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <h5 className="text-xs sm:text-sm font-bold text-[#2B1D14] truncate">
                              {dim.titulo}
                            </h5>
                            <p className="text-[11px] text-[#6A5648] hidden sm:block truncate">
                              {dim.descripcion}
                            </p>
                          </div>
                        </div>

                        {/* Recuento por Área */}
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-bold shrink-0 border ${
                            barrerasArea > 0
                              ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                              : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                          }`}
                        >
                          {barrerasArea}/{totalPreguntasArea} {barrerasArea === 1 ? 'barrera' : 'barreras'}
                        </span>
                      </div>

                      {/* Lista de Preguntas del Área */}
                      <div className="divide-y divide-[#EFE8DC]">
                        {respuestasArea.map((resp, pIdx) => {
                          const config = dim.preguntas.find((p) => p.id === resp.seccion);
                          const textoPregunta = config?.texto || resp.seccion;
                          const tieneBarrera = esPreguntaConBarrera(resp.seccion, resp.valor);

                          return (
                            <div
                              key={pIdx}
                              className="p-3.5 flex items-start justify-between text-xs hover:bg-[#FDFBF7] transition-colors gap-3"
                            >
                              <div className="flex-1 pr-2">
                                <span className="font-semibold text-[#2B1D14] block leading-relaxed">
                                  <span className="font-bold text-[#7B4D29] mr-1.5">{pIdx + 1}.</span>
                                  {textoPregunta}
                                </span>
                                {resp.nota && (
                                  <span className="text-[#7B5E43] italic block mt-1 text-[11px]">
                                    Nota clínica: {resp.nota}
                                  </span>
                                )}
                              </div>

                              <span
                                className={`px-2.5 py-0.5 rounded-md text-xs font-semibold shrink-0 border ${
                                  tieneBarrera
                                    ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                    : resp.valor === -1
                                    ? 'bg-[#EFE8DC] text-[#3C2415] border-[#C4B5A0]'
                                    : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                }`}
                              >
                                {tieneBarrera ? 'Con barrera' : resp.valor === -1 ? 'No aplica' : 'Sin barrera'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Observaciones Adicionales si existen */}
                {testSeleccionado.resultado?.otrasBarreras && testSeleccionado.resultado.otrasBarreras.trim().length > 0 && (
                  <div className="p-4 bg-white rounded-xl border-2 border-[#DDD0BF]">
                    <span className="text-xs font-bold text-[#7B4D29] uppercase tracking-wider block mb-1">
                      Otras Barreras Reportadas
                    </span>
                    <p className="text-xs sm:text-sm text-[#2B1D14] leading-relaxed">
                      {testSeleccionado.resultado.otrasBarreras}
                    </p>
                  </div>
                )}

                {/* Si no hubo ninguna respuesta */}
                {(!testSeleccionado.respuestas || testSeleccionado.respuestas.length === 0) && (
                  <div className="p-6 text-center text-[#6A5648] text-xs bg-white rounded-xl border-2 border-[#DDD0BF]">
                    No hay respuestas detalladas para esta evaluación.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#EDE6DC] border-t-2 border-[#DDD0BF] flex justify-end">
              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target px-6 py-2.5 bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white font-bold rounded-lg text-sm transition-all active:scale-[0.98] cursor-pointer shadow-md"
              >
                Cerrar Detalle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
