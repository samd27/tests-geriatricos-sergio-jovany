import React, { useState, useMemo } from 'react';
import { Toaster, toast } from 'sonner';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { PreguntaMaltratoItem } from './components/PreguntaMaltratoItem';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { SECCIONES_MALTRATO, TODAS_LAS_PREGUNTAS } from './data/catalogoPreguntas';
import { MaltratoApiService } from './services/maltratoService';
import {
  AfectacionDetalle,
  PreviewResponse,
  TestPayload,
} from './types/maltrato.types';
import { CheckCircle2, RotateCcw, Send, Loader2 } from 'lucide-react';

interface AppProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idGeriatra = 'G-010',
  idPaciente = 'P-001',
  token = '',
  modo = 'form',
}) => {
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [detallesAfectaciones, setDetallesAfectaciones] = useState<Record<string, AfectacionDetalle>>({});
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  const [cargando, setCargando] = useState<boolean>(false);
  const [analisisGuardado, setAnalisisGuardado] = useState<PreviewResponse | null>(null);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);

  const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);

  const totalPreguntas = TODAS_LAS_PREGUNTAS.length; // 22
  const totalRespondidas = useMemo(() => {
    return Object.keys(respuestas).length;
  }, [respuestas]);

  const todasRespondidas = totalRespondidas === totalPreguntas;
  const porcentaje = totalPreguntas > 0 ? Math.round((totalRespondidas / totalPreguntas) * 100) : 0;

  // Total de posibles sospechas de maltrato detectadas (respuestas con valor 1)
  const totalPosiblesMaltratos = useMemo(() => {
    return Object.values(respuestas).filter((v) => v === 1).length;
  }, [respuestas]);

  // Manejo de respuestas y sub-detalles
  const handleCambiarRespuesta = (reactivo: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setAnalisisGuardado(null);
    }
    setRespuestas((prev) => ({
      ...prev,
      [reactivo]: valor,
    }));
  };

  const handleCambiarDetalle = (reactivo: string, detalle: AfectacionDetalle) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setAnalisisGuardado(null);
    }
    setDetallesAfectaciones((prev) => {
      if (Object.keys(detalle).length === 0) {
        const copia = { ...prev };
        delete copia[reactivo];
        return copia;
      }
      return {
        ...prev,
        [reactivo]: detalle,
      };
    });
  };

  const handleCambiarNota = (reactivo: string, nota: string) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setAnalisisGuardado(null);
    }
    setNotas((prev) => ({
      ...prev,
      [reactivo]: nota,
    }));
  };

  // Simulación rápida de respuestas
  const handleAutoLlenar = () => {
    setIdTestGuardado(null);
    setAnalisisGuardado(null);
    const respuestasSimuladas: Record<string, number> = {};
    const detallesSimulados: Record<string, AfectacionDetalle> = {};

    TODAS_LAS_PREGUNTAS.forEach((p) => {
      // Simular positivo en P6 (psicológico) y P16 (económico)
      if (p.id === 'P6') {
        respuestasSimuladas[p.id] = 1;
        detallesSimulados[p.id] = {
          frecuencia: 2, // Pocas veces
          anios: 1,      // 1 año o menos
          parentesco: 'Hijo / Hija',
          sexoAgresor: 'Hombre',
        };
      } else if (p.id === 'P16') {
        respuestasSimuladas[p.id] = 1;
        detallesSimulados[p.id] = {
          frecuencia: 3, // Muchas veces
          anios: 2,      // 2 años
          parentesco: 'Yerno / Nuera',
          sexoAgresor: 'Mujer',
        };
      } else {
        respuestasSimuladas[p.id] = 0; // Negativo
      }
    });

    setRespuestas(respuestasSimuladas);
    setDetallesAfectaciones(detallesSimulados);
    toast.success('Respuestas simuladas cargadas (2 reactivos positivos)');
  };

  const handleRestablecer = () => {
    if (!idTestGuardado && totalRespondidas > 0 && !window.confirm('¿Desea restablecer todas las respuestas de la evaluación?')) {
      return;
    }
    setRespuestas({});
    setDetallesAfectaciones({});
    setNotas({});
    setObservaciones('');
    setIdTestGuardado(null);
    setAnalisisGuardado(null);
    toast.info('Formulario restablecido');
  };

  const handleGuardar = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (!todasRespondidas) {
      toast.warning(`Faltan ${totalPreguntas - totalRespondidas} preguntas por responder.`);
      return;
    }

    setCargando(true);
    const toastId = toast.loading('Registrando evaluación de maltrato...');

    const payload: TestPayload = {
      idPaciente,
      fecha: fechaActual,
      respuestas,
      detallesAfectaciones,
      notas,
      observaciones: observaciones.trim() || undefined,
    };

    try {
      const operacion = await MaltratoApiService.enviarEvaluacion(payload, token);
      setAnalisisGuardado(operacion.analisis);

      // Rastreo asíncrono
      let completado = false;
      let intentos = 0;
      let idFinal = operacion.analisis ? 1 : null;

      while (!completado && intentos < 10) {
        await new Promise((r) => setTimeout(r, 600));
        intentos++;
        try {
          const track = await MaltratoApiService.rastrearOperacion(operacion.operationId, token);
          if (track.estado === 'done') {
            completado = true;
            idFinal = track.idTest || idFinal;
          } else if (track.estado === 'failed') {
            throw new Error(track.error || 'Falla en el procesamiento de la evaluación');
          }
        } catch {
          // Si el rastreo directo falla, continuar con el análisis recibido
          if (intentos >= 3) completado = true;
        }
      }

      setIdTestGuardado(idFinal);
      setModalAbierto(true);
      toast.success('¡Evaluación registrada y procesada exitosamente!', { id: toastId });
    } catch (e: any) {
      toast.error(`Error al registrar evaluación: ${e.message}`, { id: toastId });
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] pb-16">
      <Toaster position="top-right" richColors />

      {/* Cabecera Principal */}
      <HeaderEvaluacion
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        fecha={fechaActual}
        totalRespondidas={totalRespondidas}
        totalPreguntas={totalPreguntas}
        cargando={cargando}
        onVerHistorial={() => setVista(vista === 'form' ? 'historial' : 'form')}
        onAutoLlenar={vista === 'form' ? handleAutoLlenar : undefined}
      />

      {/* Vista Historial */}
      {vista === 'historial' ? (
        <HistorialView
          idPaciente={idPaciente}
          token={token}
          onVolverAlFormulario={() => setVista('form')}
        />
      ) : (
        /* Vista Formulario */
        <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-28">
          {/* Banner de Éxito cuando ya se guardó */}
          {idTestGuardado && (
            <div className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn mb-6">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
                <div>
                  <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
                  <p className="text-xs text-[#166534]/90">
                    Test #{idTestGuardado}
                  </p>
                </div>
              </div>
              {analisisGuardado && (
                <button
                  type="button"
                  onClick={() => setModalAbierto(true)}
                  className="tap-target px-3 py-1.5 bg-white border border-[#BBF7D0] hover:bg-[#F0FDF4] text-[#166534] rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                >
                  Ver Resumen
                </button>
              )}
            </div>
          )}

          {/* Instrucciones de Sensibilización Clínica */}
          <div className="bg-[#FAF7F2] p-4 sm:p-5 rounded-2xl border border-[#DDD0BF] mb-6 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#7B4D29] mb-1">
              Instrucciones de aplicación
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#5A3A25] mb-1">
              Diga a la persona mayor:
            </p>
            <p className="text-xs sm:text-sm text-[#5C4331] italic leading-relaxed">
              &ldquo;Usted sabe que en el diario vivir se afrontan situaciones delicadas que no llegamos a compartir o confiar tan fácilmente, pero llegan a afectar nuestra tranquilidad, no obstante, el identificar lo que pasa, permitirá tomar medidas necesarias para que ya no sucedan o disminuyan esas situaciones que ponen en riesgo su integridad&rdquo;.
            </p>
          </div>

          {/* Listado de Secciones y Reactivos */}
          <div className="space-y-6">
            {SECCIONES_MALTRATO.map((seccion) => (
              <section
                key={seccion.id}
                className="bg-[#FAF7F2]/90 rounded-2xl border border-[#DDD0BF] p-4 sm:p-6 shadow-xs"
                aria-labelledby={`seccion-${seccion.id}`}
              >
                <div className="mb-4 pb-2 border-b border-[#DDD3C4]">
                  <h2
                    id={`seccion-${seccion.id}`}
                    className="text-base sm:text-lg font-black text-[#5A3A25]"
                  >
                    {seccion.titulo}
                  </h2>
                  <p className="text-xs text-[#5C4331]">{seccion.descripcion}</p>
                </div>

                <div className="space-y-3">
                  {seccion.preguntas.map((pregunta) => (
                    <PreguntaMaltratoItem
                      key={pregunta.id}
                      pregunta={pregunta}
                      valor={respuestas[pregunta.id]}
                      detalle={detallesAfectaciones[pregunta.id]}
                      onCambiarRespuesta={handleCambiarRespuesta}
                      onCambiarDetalle={handleCambiarDetalle}
                      deshabilitado={cargando}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Observaciones Generales */}
          <div className="mt-6 bg-[#FAF7F2] p-4 sm:p-5 rounded-2xl border border-[#DDD0BF]">
            <label className="block text-xs font-bold text-[#5A3A25] uppercase tracking-wider mb-2">
              Observaciones Generales de la Valoración (Opcional)
            </label>
            <textarea
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={cargando}
              placeholder="Notas generales sobre el contexto del paciente, presencia de acompañantes, lenguaje no verbal o sospechas clínicas adicionales..."
              rows={3}
              className="w-full bg-white border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-xl p-3 focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent"
            />
          </div>

        </main>
      )}

      {/* Barra de Acción Fija Inferior con el Diseño Oficial de los Tests */}
      {vista === 'form' && (
        <aside
          className="fixed bottom-0 inset-x-0 bg-[#FAF7F2]/95 backdrop-blur-md border-t-2 border-[#B38E5D] shadow-[0_-8px_24px_rgba(43,29,20,0.12)] z-30 transition-all"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          {/* Barra de progreso integrada en el borde superior */}
          <div
            className="w-full bg-[#DDD0BF] h-2 overflow-hidden"
            role="progressbar"
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso de la evaluación de maltrato"
          >
            <div
              className={`h-full transition-all duration-300 ease-out ${todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
                }`}
              style={{ width: `${porcentaje}%` }}
            />
          </div>

          <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
            {/* Indicadores de avance clínico y alertas de maltrato */}
            <div className="flex items-center gap-4 min-w-0">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                  AVANCE DE EVALUACIÓN
                </span>
                <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span>{totalRespondidas} de {totalPreguntas} reactivos</span>
                  <span className="text-[#8C7A6B]">·</span>
                  <span className="text-xs font-semibold text-[#5C4331]">
                    {todasRespondidas
                      ? 'Completo para guardar'
                      : `${totalPreguntas - totalRespondidas} pendiente${totalPreguntas - totalRespondidas > 1 ? 's' : ''}`}
                  </span>
                </div>
              </div>

              {/* Casos / Sospechas detectadas */}
              <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">PUNTAJE</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                      {totalPosiblesMaltratos}
                    </span>
                    <span className="text-xs font-semibold text-[#5C4331]">
                      / 22 pts
                    </span>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${totalRespondidas === 0
                      ? 'bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]'
                      : totalPosiblesMaltratos > 0
                        ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                        : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                    }`}
                >
                  {totalRespondidas === 0
                    ? 'Sin responder'
                    : totalPosiblesMaltratos > 0
                      ? `Posible Maltrato (${totalPosiblesMaltratos})`
                      : 'Sin Sospecha'}
                </span>
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleRestablecer}
                disabled={cargando || totalRespondidas === 0}
                className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-2xs disabled:opacity-50"
                title="Restablecer respuestas"
              >
                <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
                <span className="hidden md:inline">Restablecer</span>
              </button>

              <button
                type="button"
                onClick={handleGuardar}
                disabled={!todasRespondidas || cargando || Boolean(idTestGuardado)}
                className={`tap-target px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all active:scale-[0.98] shadow-md ${
                  idTestGuardado
                    ? 'bg-[#2E5339] text-[#E2F7E9] border border-[#1D3B26] cursor-not-allowed opacity-90 shadow-none'
                    : todasRespondidas && !cargando
                    ? 'bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white ring-2 ring-[#B38E5D]/50 cursor-pointer'
                    : 'bg-[#C4B5A0] text-[#5C4331] cursor-not-allowed opacity-75'
                }`}
                title={
                  idTestGuardado
                    ? 'Esta evaluación ya fue registrada en la base de datos'
                    : todasRespondidas
                    ? 'Guardar evaluación clínica'
                    : `Responda los ${totalPreguntas} reactivos para guardar`
                }
              >
                {cargando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Guardando...</span>
                  </>
                ) : idTestGuardado ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
                    <span>Evaluación Guardada</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Guardar Evaluación</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Modal de Resultados y Diagnóstico */}
      {modalAbierto && analisisGuardado && (
        <ResumenModal
          analisis={analisisGuardado}
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          idTest={idTestGuardado}
          onClose={() => setModalAbierto(false)}
          onCerrar={() => setModalAbierto(false)}
          onVerHistorial={() => {
            setModalAbierto(false);
            setVista('historial');
          }}
        />
      )}
    </div>
  );
};

export default App;

