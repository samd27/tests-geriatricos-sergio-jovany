import React, { useState, useMemo, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { PreguntaItem } from './components/PreguntaItem';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { PREGUNTAS_GDS15 } from './data/catalogoPreguntas';
import { Gds15ApiService } from './services/gds15Service';
import { PacienteService } from './services/pacienteService';
import { PreviewResponse, RespuestaItem, TestPayload, PacienteMockData } from './types/gds15.types';
import { RotateCcw, Send, Loader2, AlertTriangle, MessageSquare, CheckCircle2 } from 'lucide-react';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idPaciente = process.env.NODE_ENV !== 'production' ? 'P-001' : '',
  idGeriatra = process.env.NODE_ENV !== 'production' ? 'G-010' : '',
  token = '',
  modo = 'form',
}) => {
  const pacienteFinal = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
  const geriatraFinal = (idGeriatra && idGeriatra.trim().length > 0) ? idGeriatra.trim() : (process.env.NODE_ENV !== 'production' ? 'G-010' : '');
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    modo === 'historial' ? 'shell' : 'test'
  );
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [observacionesFinales, setObservacionesFinales] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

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
    setRespuestasMap({});
    setObservacionesFinales('');
    setErrorGlobal(null);
    setAnalisisGuardado(null);
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalAbierto(false);
    setOrigenHistorial('test');
    setVista('form');
  };

  // Estados de post-guardado y modal
  const [analisisGuardado, setAnalisisGuardado] = useState<PreviewResponse | null>(null);
  const [idTestGuardado, setIdTestGuardado] = useState<number | undefined>(undefined);
  const [folioGuardado, setFolioGuardado] = useState<string | undefined>(undefined);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | undefined>(undefined);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);

  // Datos precargados del paciente
  const [pacienteInfo, setPacienteInfo] = useState<PacienteMockData | null>(null);
  const [cargandoPaciente, setCargandoPaciente] = useState<boolean>(false);

  const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Cargar datos demográficos iniciales del mock de pacientes
  useEffect(() => {
    let cancelado = false;
    if (pacienteFinal) {
      setCargandoPaciente(true);
      PacienteService.obtenerPaciente(pacienteFinal, token)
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
  }, [pacienteFinal]);

  const totalPreguntas = PREGUNTAS_GDS15.length; // 15
  const totalRespondidas = Object.keys(respuestasMap).length;
  const todasRespondidas = totalRespondidas === totalPreguntas;
  const porcentaje = Math.round((totalRespondidas / totalPreguntas) * 100);

  // Cálculo en vivo del puntaje acumulado y clasificación preliminar
  const { puntajeEnVivo, categoriaEnVivo } = useMemo(() => {
    let pts = 0;
    for (const p of PREGUNTAS_GDS15) {
      const valor = respuestasMap[p.id];
      if (valor !== undefined) {
        const respondioSi = valor === 1;
        const puntosItem = p.invertida
          ? (respondioSi ? 0 : 1)
          : (respondioSi ? 1 : 0);
        pts += puntosItem;
      }
    }
    const cat = pts >= 5 ? 'SINTOMAS_DEPRESIVOS' : 'NORMAL';
    return { puntajeEnVivo: pts, categoriaEnVivo: cat };
  }, [respuestasMap]);

  const handleSelectOpcion = (idPregunta: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setRespuestasMap((prev) => ({
      ...prev,
      [idPregunta]: valor,
    }));
    setErrorGlobal(null);
  };

  const handleReiniciar = () => {
    if (!idTestGuardado && totalRespondidas > 0 && !window.confirm('¿Desea restablecer todas las respuestas de la evaluación GDS-15?')) {
      return;
    }
    setRespuestasMap({});
    setObservacionesFinales('');
    setErrorGlobal(null);
    setAnalisisGuardado(null);
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    toast.info('Formulario restablecido');
  };

  const handleAutoLlenar = () => {
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setAnalisisGuardado(null);
    // Genera respuestas balanceadas realistas para pruebas rápidas
    const simuladas: Record<string, number> = {};
    PREGUNTAS_GDS15.forEach((p, idx) => {
      // 70% de respuestas sanas, 30% sugestivas
      const sano = idx % 3 !== 0;
      simuladas[p.id] = p.invertida ? (sano ? 1 : 0) : (sano ? 0 : 1);
    });
    setRespuestasMap(simuladas);
    setObservacionesFinales('Paciente colaboró adecuadamente durante la sesión clínica y no manifestó malestar al responder.');
    setErrorGlobal(null);
  };

  const ejecutarGuardado = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (!todasRespondidas) {
      setErrorGlobal(`Por favor responda las ${totalPreguntas} preguntas antes de guardar.`);
      return;
    }

    try {
      setCargando(true);
      setErrorGlobal(null);

      const listaRespuestas: RespuestaItem[] = PREGUNTAS_GDS15.map((p) => ({
        seccion: p.id,
        valor: respuestasMap[p.id] ?? 0,
      }));

      const payload: TestPayload = {
        idPaciente: pacienteFinal,
        fechaCreacion: new Date().toISOString().split('T')[0],
        observaciones: observacionesFinales.trim().length > 0 ? observacionesFinales.trim() : undefined,
        respuestas: listaRespuestas,
      };

      const res = await Gds15ApiService.encolarTest(payload, token);

      if (res.analisis) {
        setAnalisisGuardado(res.analisis);
      } else {
        // Fallback: cálculo inmediato en cliente si no viniese en el body
        const fallbackAnalisis: PreviewResponse = {
          resultado: {
            puntuacionTotal: puntajeEnVivo,
            categoriaDepresion: categoriaEnVivo,
            observaciones: payload.observaciones,
          },
          interpretacion: puntajeEnVivo >= 5
            ? `Presencia de síntomas depresivos (${puntajeEnVivo}/15 puntos)`
            : `Estado afectivo normal (${puntajeEnVivo}/15 puntos)`,
          descripcion: puntajeEnVivo >= 5
            ? 'Puntaje de 5 o más puntos conforme a la Guía del INGER. Requiere valoración integral por geriatría o salud mental.'
            : 'Sin presencia de síntomas depresivos significativos durante la última semana.',
        };
        setAnalisisGuardado(fallbackAnalisis);
      }

      // Si tenemos operation_id, rastreamos para obtener el idTest asignado
      if (res.operation_id) {
        await new Promise((r) => setTimeout(r, 350));
        for (let intento = 0; intento < 15; intento++) {
          try {
            const trackRes = await Gds15ApiService.rastrearOperacion(res.operation_id, token);
            const est = (trackRes as any).estado || (trackRes as any).status;
            if (est === 'done' && (trackRes.idTest || trackRes.folio)) {
              if (trackRes.idTest) setIdTestGuardado(trackRes.idTest);
              if (trackRes.folio) setFolioGuardado(trackRes.folio);
              if (trackRes.numeroEvaluacion) setNumeroEvaluacionGuardado(trackRes.numeroEvaluacion);
              break;
            }
          } catch (ignored) { }
          await new Promise((r) => setTimeout(r, 400));
        }
      }

      setModalAbierto(true);
      toast.success('Evaluación GDS-15 guardada exitosamente');
    } catch (err: any) {
      console.error('Error al guardar test GDS-15:', err);
      setErrorGlobal(err.message || 'Error al comunicarse con el servidor. Intente nuevamente.');
    } finally {
      setCargando(false);
    }
  };

  if (vista === 'historial') {
    return (
      <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14]">
        <Toaster position="top-right" richColors />
        <HistorialView
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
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
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1D14] flex flex-col font-sans">
      <Toaster position="top-right" richColors />
      {/* Encabezado Superior con Botón No Invasivo de Volver al Menú */}
      <HeaderEvaluacion
        idPaciente={pacienteFinal}
        idGeriatra={geriatraFinal}
        fecha={fechaActual}
        nombrePaciente={
          pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
        }
        edadPaciente={pacienteInfo?.edad}
        totalRespondidas={totalRespondidas}
        totalPreguntas={totalPreguntas}
        puntuacionActual={puntajeEnVivo}
        cargando={cargando}
        onVerHistorial={() => handleVerHistorial('test')}
        onAutoLlenar={handleAutoLlenar}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-32">

        {/* Banner de Éxito cuando ya se guardó */}
        {(idTestGuardado || numeroEvaluacionGuardado) && (
          <div className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn mb-6">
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
            <button
              type="button"
              onClick={() => setModalAbierto(true)}
              className="tap-target px-3 py-1.5 bg-white border border-[#BBF7D0] text-[#166534] hover:bg-[#F0FDF4] rounded-lg text-xs font-bold transition shadow-2xs"
            >
              Ver Resumen
            </button>
          </div>
        )}

        {/* Notificación de Error Global */}
        {errorGlobal && (
          <div className="bg-[#FEF2F2] border-2 border-[#FECACA] rounded-xl p-4 mb-6 flex items-start gap-3 text-[#991B1B]">
            <AlertTriangle className="w-5 h-5 shrink-0 text-[#DC2626] mt-0.5" />
            <div className="text-xs sm:text-sm font-bold flex-1">{errorGlobal}</div>
          </div>
        )}

        {/* Listado de los 15 Reactivos (Únicamente Sí o No, sin campos individuales de observación) */}
        <div className="space-y-4">
          {PREGUNTAS_GDS15.map((pregunta) => (
            <PreguntaItem
              key={pregunta.id}
              pregunta={pregunta}
              valorSeleccionado={respuestasMap[pregunta.id]}
              onSelect={(val) => handleSelectOpcion(pregunta.id, val)}
            />
          ))}
        </div>

        {/* Observaciones Clínicas Finales (Solo al final de los 15 reactivos) */}
        <section className="mt-8 bg-white p-5 sm:p-6 rounded-2xl border-2 border-[#DDD0BF] shadow-xs">
          <div className="flex items-start gap-3 mb-3">
            <div className="p-2 bg-[#EDE6DC] rounded-xl text-[#7B4D29] shrink-0 border border-[#DDD0BF]">
              <MessageSquare className="w-5 h-5 text-[#7B4D29]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#2B1D14]">
                Comentarios u Observaciones Finales (Opcional)
              </h3>
              <p className="text-xs text-[#5C4331] mt-0.5 leading-relaxed">
                Pregunte explícitamente a la persona mayor si existe algún comentario u observación adicional sobre cómo se ha sentido. Indique con claridad el término de la entrevista y agradezca cordialmente su tiempo y paciencia.
              </p>
            </div>
          </div>

          <textarea
            id="observaciones-finales"
            value={observacionesFinales}
            onChange={(e) => setObservacionesFinales(e.target.value)}
            maxLength={255}
            rows={3}
            placeholder="Escriba aquí los comentarios u observaciones adicionales expresadas por el paciente o evaluador..."
            className="w-full p-3 text-xs sm:text-sm rounded-xl border-2 border-[#DDD0BF] bg-[#FAF7F2] text-[#2B1D14] focus:bg-white focus:border-[#691C32] focus:outline-hidden transition-all resize-none shadow-2xs"
          />
          <div className="flex justify-between items-center text-[11px] text-[#8C7A6B] mt-1.5">
            <span>Se registrará adjunto a la evaluación afectiva</span>
            <span>{observacionesFinales.length}/255 caracteres</span>
          </div>
        </section>
      </main>

      {/* Barra de Acción Fija Inferior (Bottom Action Bar) */}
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
          aria-label="Progreso de la evaluacion de depresion GDS-15"
        >
          <div
            className={`h-full transition-all duration-300 ease-out ${todasRespondidas ? "bg-[#16A34A]" : "bg-[#7B4D29]"
              }`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>

        <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
          {/* Indicadores de avance clinico y puntaje */}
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

            {/* Puntaje acumulado en vivo */}
            <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">Puntaje</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                    {puntajeEnVivo}
                  </span>
                  <span className="text-xs font-semibold text-[#5C4331]">/ 15 pts</span>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${totalRespondidas === 0
                  ? "bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]"
                  : categoriaEnVivo === "SINTOMAS_DEPRESIVOS"
                    ? "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]"
                    : "bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]"
                  }`}
              >
                {totalRespondidas === 0
                  ? "Sin responder"
                  : categoriaEnVivo === "SINTOMAS_DEPRESIVOS"
                    ? "Sintomas Depresivos"
                    : "Normal"}
              </span>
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

      {/* Modal de Reporte e Impresión */}
      {modalAbierto && analisisGuardado && (
        <ResumenModal
          analisis={analisisGuardado}
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          idTest={idTestGuardado}
          folio={folioGuardado}
          numeroEvaluacion={numeroEvaluacionGuardado}
          onClose={() => setModalAbierto(false)}
          onCerrar={() => setModalAbierto(false)}
          onVerHistorial={() => {
            handleVerHistorial('modal');
          }}
        />
      )}
    </div>
  );
};

export default App;
