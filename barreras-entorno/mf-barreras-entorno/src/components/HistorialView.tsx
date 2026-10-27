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
  X,
  FileText
} from 'lucide-react';
import { BarrerasApiService } from '../services/barrerasService';
import { HistorialItem, TestDetalleResponse } from '../types/barreras.types';
import { CATALOGO_DIMENSIONES } from '../data/catalogoPreguntas';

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

  const cargarHistorial = async () => {
    try {
      setCargando(true);
      setError(null);
      const data = await BarrerasApiService.obtenerHistorial(idPaciente, token);
      setHistorial(data || []);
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
                <p className="text-base sm:text-lg font-extrabold text-[#2B1D14] mt-1">
                  📅 {historial[0]?.fechaCreacion || '—'}
                </p>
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
                const badge = getBadgeInterpretacion(item.interpretacion);
                const IconoBadge = badge.icono;

                return (
                  <div
                    key={item.idTest}
                    className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] p-5 shadow-sm transition-all hover:border-[#8D5B36] hover:shadow-md"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* Columna Izquierda: Identificador y Diagnóstico */}
                      <div className="space-y-2.5 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs font-extrabold bg-[#EDE6DC] text-[#3C2415] px-2.5 py-1 rounded-md border border-[#C9BBA7]">
                            Test #{item.idTest}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B1D14] bg-white border border-[#D5C9B8] px-2.5 py-1 rounded-md">
                            <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                            {item.fechaCreacion}
                          </span>
                          <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border ${badge.clase}`}>
                            <IconoBadge className="w-3.5 h-3.5 shrink-0" />
                            {item.interpretacion}
                          </span>
                        </div>

                        {/* Fila de Dimensiones Clínicas */}
                        <div className="flex flex-wrap gap-2 pt-1 text-xs">
                          {/* Domicilio */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border ${
                              item.barrerasMovilidadDomicilio
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                            }`}
                          >
                            <Home className="w-3.5 h-3.5" />
                            Domicilio: {item.barrerasMovilidadDomicilio ? 'Con Barreras' : 'Sin Barreras'}
                          </span>

                          {/* Exterior */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border ${
                              item.barrerasMovilidadExterior
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                            }`}
                          >
                            <Footprints className="w-3.5 h-3.5" />
                            Exterior: {item.barrerasMovilidadExterior ? 'Con Barreras' : 'Sin Barreras'}
                          </span>

                          {/* Transporte */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border ${
                              item.barrerasMovilidadTransporte
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                            }`}
                          >
                            <Bus className="w-3.5 h-3.5" />
                            Transporte: {item.barrerasMovilidadTransporte ? 'Con Barreras' : 'Accesible'}
                          </span>

                          {/* Actividad Física */}
                          {item.barrerasActividadFisica && (
                            <span className="inline-flex items-center gap-1 bg-white text-[#3C2415] border border-[#DDD0BF] px-2.5 py-1 rounded-md font-bold">
                              <Activity className="w-3.5 h-3.5 text-[#7B4D29]" />
                              Act. Física: {item.barrerasActividadFisica}
                            </span>
                          )}

                          {/* Dispositivos Auxiliares */}
                          {item.barrerasDispositivosAuxiliares && (
                            <span className="inline-flex items-center gap-1 bg-white text-[#3C2415] border border-[#DDD0BF] px-2.5 py-1 rounded-md font-bold">
                              <ShieldAlert className="w-3.5 h-3.5 text-[#7B4D29]" />
                              Disp. Auxiliares: {item.barrerasDispositivosAuxiliares}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Botón Acción Ver Detalle */}
                      <div className="shrink-0 flex items-center">
                        <button
                          type="button"
                          onClick={() => abrirDetalle(item.idTest)}
                          disabled={cargandoDetalle}
                          className="tap-target w-full sm:w-auto px-4 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-[0.98] cursor-pointer"
                          title={`Consultar desglose completo del test #${item.idTest}`}
                        >
                          <span>Ver Detalle Completo</span>
                          <ChevronRight className="w-4 h-4 text-[#7B4D29]" />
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
          className="fixed inset-0 z-50 overflow-y-auto bg-[#2B1D14]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
        >
          <div className="bg-[#FAF7F2] rounded-2xl shadow-2xl border-2 border-[#8D5B36] max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header Pleca Café */}
            <div className="bg-[#3C2415] text-[#FAF7F2] px-5 py-4 border-b-2 border-[#B38E5D] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#5A3A25] border border-[#C8AD8D] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#FAF7F2]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    Detalle de Evaluación #{testSeleccionado.idTest}
                  </h3>
                  <p className="text-xs text-[#D6C2A9] font-medium">
                    Paciente: <strong className="text-white">{testSeleccionado.idPaciente}</strong> • Fecha:{' '}
                    <strong className="text-white">{testSeleccionado.fechaCreacion}</strong>
                    {testSeleccionado.idGeriatra && (
                      <span> • Evaluador: <strong className="text-white">{testSeleccionado.idGeriatra}</strong></span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="tap-target p-2 text-[#E5D5C0] hover:text-white hover:bg-[#5A3A25] rounded-lg transition-colors cursor-pointer"
                aria-label="Cerrar modal de detalle"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
              {/* Interpretación Clínica */}
              <div className="p-4 bg-white rounded-xl border-2 border-[#DDD0BF] shadow-xs">
                <span className="text-xs font-extrabold text-[#7B4D29] uppercase tracking-wider block mb-1">
                  Interpretación Diagnóstica
                </span>
                <p className="text-base font-extrabold text-[#2B1D14] mb-1.5">
                  {testSeleccionado.interpretacion}
                </p>
                <p className="text-xs sm:text-sm text-[#5C4331] leading-relaxed">
                  {testSeleccionado.descripcion}
                </p>
              </div>

              {/* Desglose por Dimensión */}
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-[#7B4D29] uppercase tracking-wider mb-3">
                  Respuestas del Instrumento EC0964
                </h4>

                <div className="border-2 border-[#DDD0BF] rounded-xl overflow-hidden divide-y divide-[#DDD0BF] bg-white">
                  {testSeleccionado.respuestas && testSeleccionado.respuestas.length > 0 ? (
                    testSeleccionado.respuestas.map((resp, idx) => {
                      let preguntaTexto = resp.seccion;
                      for (const sec of CATALOGO_DIMENSIONES) {
                        const encontrada = sec.preguntas.find((p: any) => p.id === resp.seccion);
                        if (encontrada) {
                          preguntaTexto = `${sec.titulo} — ${encontrada.texto}`;
                          break;
                        }
                      }

                      return (
                        <div
                          key={idx}
                          className="p-3.5 flex items-start justify-between text-xs hover:bg-[#FAF7F2] transition-colors gap-3"
                        >
                          <div className="flex-1 pr-2">
                            <span className="font-semibold text-[#2B1D14] block leading-relaxed">
                              {preguntaTexto}
                            </span>
                            {resp.nota && (
                              <span className="text-[#7B5E43] italic block mt-0.5">
                                Nota clínica: {resp.nota}
                              </span>
                            )}
                          </div>

                          <span
                            className={`px-3 py-1 rounded-md font-extrabold uppercase tracking-wider shrink-0 border ${
                              resp.valor === 1
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                : resp.valor === 0
                                ? 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                : 'bg-[#EFE8DC] text-[#3C2415] border-[#C4B5A0]'
                            }`}
                          >
                            {resp.valor === 1 ? 'Sí / Con Barrera' : resp.valor === 0 ? 'No / Sin Barrera' : 'N/A'}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-center text-[#6A5648] text-xs">
                      No hay respuestas detalladas para esta evaluación.
                    </div>
                  )}
                </div>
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
