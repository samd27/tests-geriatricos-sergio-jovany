import React, { useState, useMemo, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { PreguntaMaltratoItem } from './components/PreguntaMaltratoItem';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { BottomActionBar } from './components/BottomActionBar';
import { SECCIONES_MALTRATO, TODAS_LAS_PREGUNTAS } from './data/catalogoPreguntas';
import { MaltratoApiService } from './services/maltratoService';
import {
  AfectacionDetalle,
  PreviewResponse,
  TestPayload,
} from './types/maltrato.types';
import { CheckCircle2 } from 'lucide-react';

export interface AppProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
  modo?: 'form' | 'historial' | 'evaluacion';
}

export const App: React.FC<AppProps> = ({
  idGeriatra: propGeriatra,
  idPaciente: propPaciente,
  token: propToken,
  modo = 'form',
}) => {
  // Extracción de parámetros de contexto (props, URL search o Hash del Shell)
  const [idPaciente, setIdPaciente] = useState<string>(() => {
    if (propPaciente) return propPaciente;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('idPaciente')) return searchParams.get('idPaciente')!;
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 3 && pathParts[1] === 'form') {
      return pathParts[3] || (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
    }
    return process.env.NODE_ENV !== 'production' ? 'P-001' : '';
  });

  const [idGeriatra, setIdGeriatra] = useState<string>(() => {
    if (propGeriatra) return propGeriatra;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('idGeriatra')) return searchParams.get('idGeriatra')!;
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 3 && pathParts[1] === 'form') {
      return pathParts[2] || (process.env.NODE_ENV !== 'production' ? 'G-010' : '');
    }
    return process.env.NODE_ENV !== 'production' ? 'G-010' : '';
  });

  const [token, setToken] = useState<string>(() => {
    if (propToken) return propToken;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('token')) return searchParams.get('token')!;
    const hash = window.location.hash;
    if (hash.includes('codigo=')) {
      const match = hash.match(/codigo=([^&]+)/);
      return match ? match[1] : '';
    }
    return '';
  });

  useEffect(() => {
    if (propPaciente) setIdPaciente(propPaciente);
  }, [propPaciente]);

  useEffect(() => {
    if (propGeriatra) setIdGeriatra(propGeriatra);
  }, [propGeriatra]);

  useEffect(() => {
    if (propToken) setToken(propToken);
  }, [propToken]);

  const pacienteFinal = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
  const geriatraFinal = (idGeriatra && idGeriatra.trim().length > 0) ? idGeriatra.trim() : (process.env.NODE_ENV !== 'production' ? 'G-010' : '');

  // Vistas y navegación adaptativa
  const [vista, setVista] = useState<'form' | 'historial'>(
    modo === 'historial' ? 'historial' : 'form'
  );
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    modo === 'historial' ? 'shell' : 'test'
  );

  useEffect(() => {
    if (modo) {
      setVista(modo === 'historial' ? 'historial' : 'form');
      if (modo === 'historial') {
        setOrigenHistorial('shell');
      }
    }
  }, [modo]);

  const handleVerHistorial = (origen: 'test' | 'modal' = 'test') => {
    setOrigenHistorial(origen);
    setVista('historial');
  };

  const handleVolverAEvaluacion = () => {
    setVista('form');
    if (origenHistorial === 'modal') {
      setModalAbierto(true);
    }
  };

  const handleNuevaEvaluacion = () => {
    setModalAbierto(false);
    setAnalisisGuardado(null);
    setRespuestas({});
    setDetallesAfectaciones({});
    setNotas({});
    setObservaciones('');
    setIdTestGuardado(null);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setOrigenHistorial('test');
    setVista('form');
  };

  // Estados del formulario clínico
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [detallesAfectaciones, setDetallesAfectaciones] = useState<Record<string, AfectacionDetalle>>({});
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  const [cargando, setCargando] = useState<boolean>(false);
  const [analisisGuardado, setAnalisisGuardado] = useState<PreviewResponse | null>(null);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);
  const [folioGuardado, setFolioGuardado] = useState<string | undefined>(undefined);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | undefined>(undefined);

  const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);

  const totalPreguntas = TODAS_LAS_PREGUNTAS.length; // 22
  const totalRespondidas = useMemo(() => {
    return Object.keys(respuestas).length;
  }, [respuestas]);

  const todasRespondidas = totalRespondidas === totalPreguntas;

  // Total de reactivos afirmativos detectados (respuestas con valor 1)
  const totalPosiblesMaltratos = useMemo(() => {
    return Object.values(respuestas).filter((v) => v === 1).length;
  }, [respuestas]);

  // Manejo de respuestas y sub-detalles
  const handleCambiarRespuesta = (reactivo: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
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
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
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

  // Simulación rápida de respuestas
  const handleAutoLlenar = () => {
    setIdTestGuardado(null);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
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
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setAnalisisGuardado(null);
    toast.info('Formulario restablecido');
  };

  const handleGuardar = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (!todasRespondidas) {
      toast.warning(`Faltan ${totalPreguntas - totalRespondidas} reactivos por responder.`);
      return;
    }

    setCargando(true);
    const toastId = toast.loading('Registrando evaluación de maltrato...');

    const payload: TestPayload = {
      idPaciente: pacienteFinal,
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
      let idFinal = 1;
      let folioFinal: string | undefined = undefined;
      let numEvalFinal: number | undefined = undefined;

      const opId = operacion.operationId || (operacion as any).idOperacion;

      while (!completado && intentos < 12) {
        await new Promise((r) => setTimeout(r, 600));
        intentos++;
        try {
          const track = await MaltratoApiService.rastrearOperacion(opId, token);
          if (track.estado === 'done') {
            completado = true;
            if (track.idTest) idFinal = track.idTest;
            if (track.folio) folioFinal = track.folio;
            if (track.numeroEvaluacion) numEvalFinal = track.numeroEvaluacion;
          } else if (track.estado === 'failed') {
            throw new Error(track.error || 'Falla en el procesamiento de la evaluación');
          }
        } catch (trackErr: any) {
          if (trackErr?.message && trackErr.message.includes('Falla')) {
            throw trackErr;
          }
          if (intentos >= 4) completado = true;
        }
      }

      setIdTestGuardado(idFinal);
      setFolioGuardado(folioFinal || `MALT-${String(idFinal).padStart(4, '0')}`);
      setNumeroEvaluacionGuardado(numEvalFinal || 1);
      setModalAbierto(true);
      toast.success('¡Evaluación registrada y procesada exitosamente!', { id: toastId });
    } catch (e: any) {
      toast.error(`Error al registrar evaluación: ${e.message}`, { id: toastId });
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      <Toaster position="top-right" richColors />

      {/* Vista Historial */}
      {vista === 'historial' ? (
        <HistorialView
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          token={token}
          nombreInstrumento="Historial de Evaluaciones de Maltrato Geriátrico"
          dominioTexto="Valoración Geriátrica Integral · Entorno Social"
          descripcionTest="evaluaciones de detección de maltrato"
          origen={origenHistorial}
          onNuevaEvaluacion={handleNuevaEvaluacion}
          onVolver={handleVolverAEvaluacion}
        />
      ) : (
        /* Vista Formulario */
        <div className="min-h-screen flex flex-col pb-20">
          {/* Top Bar Institucional + Sub-cabecera */}
          <HeaderEvaluacion
            idPaciente={pacienteFinal}
            idGeriatra={geriatraFinal}
            fecha={fechaActual}
            nombreInstrumento="Escala Geriátrica de Maltrato (EGM)"
            anexoTexto="Valoración Geriátrica Integral · Escala Geriátrica de Maltrato (INGER · Anexo 22)"
            cargando={cargando}
            onVerHistorial={() => handleVerHistorial('test')}
            onAutoLlenar={handleAutoLlenar}
          />

          <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-28 w-full flex-1">
            {/* Banner de Éxito cuando ya se guardó (Solo botón 'Ver Resumen', sin duplicar historial) */}
            {idTestGuardado && (
              <div className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn mb-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
                    <p className="text-xs text-[#166534]/90">
                      Test #{numeroEvaluacionGuardado ?? idTestGuardado} · Folio:{' '}
                      <span className="font-mono font-bold">
                        {folioGuardado || `MALT-${String(idTestGuardado).padStart(4, '0')}`}
                      </span>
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
                className="w-full bg-white border border-[#DDD0BF] text-[#2B1D14] text-xs sm:text-sm rounded-xl p-3 focus:ring-2 focus:ring-[#B38E5D] focus:border-transparent outline-none"
              />
            </div>
          </main>

          {/* Barra de Acción Fija Inferior Canónica */}
          <BottomActionBar
            itemsRespondidos={totalRespondidas}
            totalCriterios={totalPreguntas}
            puntuacionTotal={totalPosiblesMaltratos}
            maxPuntos={totalPreguntas}
            unidadPuntaje="pts"
            nombreItem="reactivos"
            todasRespondidas={todasRespondidas}
            enviando={cargando}
            idTestGuardado={idTestGuardado}
            badgeClasificacion={
              totalRespondidas === 0
                ? { texto: 'Sin responder', cls: 'bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]' }
                : totalPosiblesMaltratos > 0
                ? { texto: 'Posible Maltrato', cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]' }
                : { texto: 'Sin Sospecha', cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]' }
            }
            onReiniciar={handleRestablecer}
            onGuardar={handleGuardar}
          />
        </div>
      )}

      {/* Modal de Resultados y Diagnóstico Normalizado */}
      {modalAbierto && analisisGuardado && (
        <ResumenModal
          analisis={analisisGuardado}
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          idTest={idTestGuardado}
          folio={folioGuardado}
          numeroEvaluacion={numeroEvaluacionGuardado}
          observaciones={observaciones}
          onCerrar={() => setModalAbierto(false)}
          onVerHistorial={() => {
            setModalAbierto(false);
            handleVerHistorial('modal');
          }}
          onNueva={handleNuevaEvaluacion}
        />
      )}
    </div>
  );
};

export default App;
