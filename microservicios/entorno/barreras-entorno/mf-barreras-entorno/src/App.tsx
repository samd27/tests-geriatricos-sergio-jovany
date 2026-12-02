import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { CATALOGO_DIMENSIONES, esPreguntaConBarrera } from './data/catalogoPreguntas';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { SeccionCard } from './components/SeccionCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { BarrerasApiService } from './services/barrerasService';
import { PacienteService } from './services/pacienteService';
import { PreviewResponse, TestPayload, RespuestaPayload, PacienteMockData } from './types/barreras.types';
import { CheckCircle2, RotateCcw, Send, Loader2 } from 'lucide-react';

interface AppProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idGeriatra = process.env.NODE_ENV !== 'production' ? 'G-010' : '',
  idPaciente = process.env.NODE_ENV !== 'production' ? 'P-001' : '',
  token = '',
  modo = 'form',
}) => {
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    modo === 'historial' ? 'shell' : 'test'
  );
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [otrasBarreras, setOtrasBarreras] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [datosPreview, setDatosPreview] = useState<PreviewResponse | null>(null);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);
  const [folioGuardado, setFolioGuardado] = useState<string | undefined>(undefined);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (modo) {
      setVista(modo);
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
    setRespuestas({});
    setNotas({});
    setOtrasBarreras('');
    setDatosPreview(null);
    setIdTestGuardado(null);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalAbierto(false);
    setOrigenHistorial('test');
    setVista('form');
  };

  // Datos precargados del paciente
  const [pacienteInfo, setPacienteInfo] = useState<PacienteMockData | null>(null);
  const [cargandoPaciente, setCargandoPaciente] = useState<boolean>(false);

  const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Cargar datos demográficos iniciales del mock de pacientes
  useEffect(() => {
    let cancelado = false;
    if (idPaciente) {
      setCargandoPaciente(true);
      PacienteService.obtenerPaciente(idPaciente, token)
        .then((datos) => {
          if (!cancelado && datos) {
            setPacienteInfo(datos);
            toast.info(`Expediente precargado: ${datos.nombres} ${datos.apellidoPaterno}`, {
              description: `Edad: ${datos.edad} años.`,
              duration: 4000,
            });
          }
        })
        .finally(() => {
          if (!cancelado) setCargandoPaciente(false);
        });
    }
    return () => {
      cancelado = true;
    };
  }, [idPaciente]);

  // Cálculo de preguntas totales activas según condicionales
  const preguntasActivas = useMemo(() => {
    return CATALOGO_DIMENSIONES.flatMap((d) =>
      d.preguntas.filter((p) => !p.condicion || p.condicion(respuestas))
    );
  }, [respuestas]);

  const totalPreguntas = preguntasActivas.length;
  const totalRespondidas = useMemo(() => {
    return preguntasActivas.filter((p) => respuestas[p.id] !== undefined).length;
  }, [preguntasActivas, respuestas]);

  const todasRespondidas = totalPreguntas > 0 && totalRespondidas === totalPreguntas;
  const porcentaje = totalPreguntas > 0 ? Math.round((totalRespondidas / totalPreguntas) * 100) : 0;

  // Conteo en vivo de factores de barrera detectados según criterio clínico del EC0964
  const totalBarreras = useMemo(() => {
    return preguntasActivas.filter((p) => esPreguntaConBarrera(p.id, respuestas[p.id])).length;
  }, [preguntasActivas, respuestas]);

  const handleCambiarValor = (id: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setRespuestas((prev) => ({ ...prev, [id]: valor }));
  };

  const handleCambiarNota = (id: string, nota: string) => {
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setNotas((prev) => ({ ...prev, [id]: nota }));
  };

  const construirPayload = (): TestPayload => {
    const respuestasArray: RespuestaPayload[] = preguntasActivas
      .filter((p) => respuestas[p.id] !== undefined)
      .map((p) => ({
        seccion: p.id,
        valor: respuestas[p.id],
        nota: notas[p.id] || '',
      }));

    return {
      idPaciente,
      fechaCreacion: fechaActual,
      otrasBarreras: otrasBarreras.trim() || undefined,
      respuestas: respuestasArray,
    };
  };

  const handleAutoLlenar = () => {
    setIdTestGuardado(null);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setDatosPreview(null);
    const respuestasNuevas: Record<string, number> = {};
    const notasNuevas: Record<string, string> = {};

    CATALOGO_DIMENSIONES.forEach((dim, dimIdx) => {
      dim.preguntas.forEach((p, pIdx) => {
        respuestasNuevas[p.id] = (dimIdx + pIdx) % 2 === 0 ? 1 : 0;
      });
    });

    // Activar y responder condiciones dependientes para cubrir el 100%
    respuestasNuevas['DOM_VIVIENDA_IDONEA'] = 0;
    respuestasNuevas['DOM_EQUIPAMIENTO_DISP'] = 1;
    respuestasNuevas['DOM_POSIBILIDAD_CAMBIO'] = 0;

    respuestasNuevas['ACT_COMUNIDAD_PROMUEVE'] = 1;
    respuestasNuevas['ACT_INSTALACIONES_ADECUADAS'] = 0;
    respuestasNuevas['ACT_COMUNIDAD_SEGURA'] = 1;

    respuestasNuevas['ACT_TRABAJO_PROMUEVE'] = 1;
    respuestasNuevas['ACT_REALIZA_EN_TRABAJO'] = 1;

    respuestasNuevas['AUX_PRESCRIPCION'] = 1;
    respuestasNuevas['AUX_REQUIERE'] = 1;
    respuestasNuevas['AUX_DISPONE'] = 1;
    respuestasNuevas['AUX_GRATUITA_GOBIERNO'] = 0;
    respuestasNuevas['AUX_ACUDIDO_OTRO_LUGAR'] = 1;

    notasNuevas['DOM_ESPACIO_SUFICIENTE'] = 'Paciente refiere dificultad de paso en pasillo central.';

    setRespuestas(respuestasNuevas);
    setNotas(notasNuevas);
    setOtrasBarreras('Prueba automática: banqueta con baches y falta de rampa en acceso.');
    toast.success('Todas las preguntas se han respondido automáticamente para pruebas');
  };

  const handleReiniciar = () => {
    if (!idTestGuardado && totalRespondidas > 0 && !window.confirm('¿Desea restablecer todas las respuestas del test?')) {
      return;
    }
    setRespuestas({});
    setNotas({});
    setOtrasBarreras('');
    setIdTestGuardado(null);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setDatosPreview(null);
    toast.info('Formulario restablecido');
  };

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Guardado Asíncrono con Análisis Directo (Enqueue + Track)
  const ejecutarGuardado = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (totalRespondidas < totalPreguntas || totalPreguntas === 0) {
      toast.error(
        `No es posible guardar: faltan ${totalPreguntas - totalRespondidas} preguntas por responder.`
      );
      return;
    }

    try {
      setCargando(true);
      const payload = construirPayload();
      const idempotencyKey = `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      // Una sola petición: guarda y devuelve el análisis clínico en la misma respuesta
      const encolarRes = await BarrerasApiService.encolarTest(payload, token, idempotencyKey);
      const operation_id = encolarRes.operation_id;
      const analisis = encolarRes.analisis;

      // Espera inicial de procesamiento (el worker procesa en < 100ms)
      await new Promise((res) => setTimeout(res, 350));

      let completado = false;
      let intentos = 0;
      const maxIntentos = 25;

      while (!completado && intentos < maxIntentos && isMountedRef.current) {
        intentos++;
        const track = await BarrerasApiService.consultarTrack(operation_id, token);
        if (!isMountedRef.current) break;

        const estado = (track as any).estado || track.status;
        if (estado === 'done') {
          completado = true;
          setIdTestGuardado(track.idTest);
          if (track.folio) setFolioGuardado(track.folio);
          if (track.numeroEvaluacion) setNumeroEvaluacionGuardado(track.numeroEvaluacion);
          if (analisis) {
            setDatosPreview(analisis);
          }
          setModalAbierto(true);
          toast.success(`Evaluación guardada exitosamente (Test #${track.numeroEvaluacion ?? track.idTest}${track.folio ? ` · Folio ${track.folio}` : ''})`);
          break;
        } else if (estado === 'failed') {
          throw new Error(track.error || 'La operación falló al procesarse en el worker');
        }

        await new Promise((res) => setTimeout(res, 500));
      }

      if (!completado && isMountedRef.current) {
        if (analisis) {
          setDatosPreview(analisis);
          setModalAbierto(true);
        }
        toast.warning('La operación continúa procesándose en segundo plano.');
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        toast.error(err.message || 'Error guardando evaluación');
      }
    } finally {
      if (isMountedRef.current) {
        setCargando(false);
      }
    }
  };

  if (vista === 'historial') {
    return (
      <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14]">
        <Toaster position="top-right" richColors />
        <HistorialView
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          token={token}
          nombrePaciente={
            pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
          }
          edadPaciente={pacienteInfo?.edad}
          origen={origenHistorial}
          onNuevaEvaluacion={handleNuevaEvaluacion}
          onVolver={handleVolverAEvaluacion}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      <Toaster position="top-right" richColors />

      <HeaderEvaluacion
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        fecha={fechaActual}
        nombrePaciente={
          pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
        }
        edadPaciente={pacienteInfo?.edad}
        totalRespondidas={totalRespondidas}
        totalPreguntas={totalPreguntas}
        totalBarreras={totalBarreras}
        cargando={cargando}
        onAutoLlenar={handleAutoLlenar}
        onVerHistorial={() => handleVerHistorial('test')}
      />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 pb-32 space-y-5">
        {/* Banner de Éxito cuando ya se guardó */}
        {idTestGuardado && (
          <div className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
              <div>
                <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
                <p className="text-xs text-[#166534]/90">
                  Test #{numeroEvaluacionGuardado ?? idTestGuardado}
                  {folioGuardado && ` · Folio oficial: ${folioGuardado}`}
                </p>
              </div>
            </div>
            {datosPreview && (
              <button
                type="button"
                onClick={() => setModalAbierto(true)}
                className="tap-target px-3 py-1.5 bg-white border border-[#BBF7D0] text-[#166534] hover:bg-[#F0FDF4] rounded-lg text-xs font-bold transition shadow-2xs"
              >
                Ver Resumen
              </button>
            )}
          </div>
        )}

        {/* Acordeones por Dimensión Clínica */}
        <div className="space-y-4">
          {CATALOGO_DIMENSIONES.map((dim, dimIdx) => (
            <SeccionCard
              key={dim.id}
              seccion={dim}
              numeroSeccion={dimIdx + 1}
              respuestas={respuestas}
              notas={notas}
              onCambiarValor={handleCambiarValor}
              onCambiarNota={handleCambiarNota}
            />
          ))}
        </div>

        {/* Sección Final de Otras Barreras */}
        <div className="p-5 sm:p-6 bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
            <label htmlFor="otras-barreras" className="block text-sm font-bold text-[#3C2415]">
              Otras barreras del entorno no contempladas en las secciones anteriores (opcional):
            </label>
            <span
              className={`text-xs font-semibold tabular-nums shrink-0 ${
                otrasBarreras.length >= 240 ? 'text-[#B91C1C] font-bold' : 'text-[#7B5E43]'
              }`}
            >
              {otrasBarreras.length}/255 caracteres
            </span>
          </div>
          <textarea
            id="otras-barreras"
            rows={3}
            maxLength={255}
            value={otrasBarreras}
            onChange={(e) => setOtrasBarreras(e.target.value.slice(0, 255))}
            placeholder="Describa factores particulares del entorno (ej. obras públicas inconclusas, ausencia de alumbrado público, fauna nociva)..."
            className="w-full px-3.5 py-2.5 text-base bg-white border-2 border-[#B8A995] rounded-lg focus:border-[#691C32] text-[#2B1D14] transition-colors outline-none"
          />
        </div>
      </main>

      {/* Pie de Plataforma Alineado al Shell */}
      {/* Barra de accion fija inferior con estilo institucional y barra de progreso */}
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
          aria-label="Progreso de la evaluacion de barreras del entorno"
        >
          <div
            className={`h-full transition-all duration-300 ease-out ${
              todasRespondidas ? "bg-[#16A34A]" : "bg-[#7B4D29]"
            }`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>

        <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
          {/* Indicadores de avance clinico y barreras detectadas */}
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                Avance de Evaluacion
              </span>
              <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap mt-0.5">
                <span>{totalRespondidas} de {totalPreguntas} preguntas</span>
                <span className="text-[#8C7A6B]">·</span>
                <span className="text-xs font-semibold text-[#5C4331]">
                  {todasRespondidas
                    ? "Completo para guardar"
                    : `${totalPreguntas - totalRespondidas} pendiente${totalPreguntas - totalRespondidas > 1 ? "s" : ""}`}
                </span>
              </div>
            </div>

            {/* Barreras detectadas en vivo */}
            <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">Barreras</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                    {totalBarreras}
                  </span>
                  <span className="text-xs font-semibold text-[#5C4331]">
                    {totalBarreras === 1 ? "factor" : "factores"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Botones de accion */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReiniciar}
              disabled={cargando}
              className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
              title="Restablecer respuestas"
            >
              <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
              <span className="hidden md:inline">Restablecer</span>
            </button>

            <button
              type="button"
              onClick={ejecutarGuardado}
              disabled={cargando || !todasRespondidas || Boolean(idTestGuardado)}
              className={`tap-target px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all active:scale-[0.98] shadow-md ${
                idTestGuardado
                  ? 'bg-[#2E5339] text-[#E2F7E9] border border-[#1D3B26] cursor-not-allowed opacity-90 shadow-none'
                  : todasRespondidas
                  ? 'bg-[#3C2415] hover:bg-[#4F321F] border border-[#2B1D14] text-white ring-2 ring-[#B38E5D]/50 cursor-pointer'
                  : 'bg-[#C4B5A0] text-[#5C4331] cursor-not-allowed opacity-75'
              }`}
              title={
                idTestGuardado
                  ? 'Esta evaluación ya fue registrada en la base de datos'
                  : todasRespondidas
                  ? 'Guardar evaluación clínica'
                  : `Responda las ${totalPreguntas} preguntas para guardar`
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

      {/* Modal de Resultados */}
      {modalAbierto && datosPreview && (
        <ResumenModal
          datos={datosPreview}
          respuestas={respuestas}
          idTest={idTestGuardado}
          folio={folioGuardado}
          numeroEvaluacion={numeroEvaluacionGuardado}
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          onCerrar={() => setModalAbierto(false)}
          onVerHistorial={() => handleVerHistorial('modal')}
        />
      )}
    </div>
  );
};

export default App;
