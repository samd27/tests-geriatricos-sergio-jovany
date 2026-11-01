import React, { useState, useMemo } from 'react';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { PreguntaItem } from './components/PreguntaItem';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { PREGUNTAS_GDS15 } from './data/catalogoPreguntas';
import { Gds15ApiService } from './services/gds15Service';
import { PreviewResponse, RespuestaItem, TestPayload } from './types/gds15.types';
import { RotateCcw, Send, Loader2, Info, AlertTriangle, MessageSquare } from 'lucide-react';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idPaciente = 'P-001',
  idGeriatra = 'G-010',
  token = '',
  modo = 'form',
}) => {
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [observacionesFinales, setObservacionesFinales] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

  // Estados de post-guardado y modal
  const [analisisGuardado, setAnalisisGuardado] = useState<PreviewResponse | null>(null);
  const [idTestGuardado, setIdTestGuardado] = useState<number | undefined>(undefined);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);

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
    setRespuestasMap((prev) => ({
      ...prev,
      [idPregunta]: valor,
    }));
    setErrorGlobal(null);
  };

  const handleReiniciar = () => {
    if (window.confirm('¿Desea restablecer todas las respuestas de la evaluación GDS-15?')) {
      setRespuestasMap({});
      setObservacionesFinales('');
      setErrorGlobal(null);
      setAnalisisGuardado(null);
      setIdTestGuardado(undefined);
    }
  };

  const handleAutoLlenar = () => {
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
        idPaciente: idPaciente || 'P-001',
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

      setModalAbierto(true);

      // Si tenemos operation_id, rastreamos en segundo plano para obtener el idTest
      if (res.operation_id) {
        (async () => {
          for (let intento = 0; intento < 10; intento++) {
            await new Promise((r) => setTimeout(r, 1200));
            try {
              const trackRes = await Gds15ApiService.rastrearOperacion(res.operation_id, token);
              if (trackRes.estado === 'done' && trackRes.idTest) {
                setIdTestGuardado(trackRes.idTest);
                break;
              }
            } catch (ignored) {}
          }
        })();
      }
    } catch (err: any) {
      console.error('Error al guardar test GDS-15:', err);
      setErrorGlobal(err.message || 'Error al comunicarse con el servidor. Intente nuevamente.');
    } finally {
      setCargando(false);
    }
  };

  if (vista === 'historial') {
    return (
      <HistorialView
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        token={token}
        onNuevaEvaluacion={() => setVista('form')}
      />
    );
  }

  const hoyStr = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1D14] flex flex-col font-sans">
      {/* Encabezado Superior con Botón No Invasivo de Volver al Menú */}
      <HeaderEvaluacion
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        fecha={hoyStr}
        totalRespondidas={totalRespondidas}
        totalPreguntas={totalPreguntas}
        puntuacionActual={puntajeEnVivo}
        cargando={cargando}
        onVerHistorial={() => setVista('historial')}
        onAutoLlenar={handleAutoLlenar}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-32">
        {/* Banner de Instrucciones Clínicas Oficiales (Guía INGER · Anexo 5 y Protocolo Audiovisual) */}
        <section className="bg-[#FAF7F2] border-2 border-[#B38E5D] rounded-2xl p-4 sm:p-5 mb-6 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-[#EDE6DC] rounded-xl text-[#7B4D29] shrink-0 border border-[#DDD0BF] shadow-2xs">
              <Info className="w-5 h-5 text-[#7B4D29]" />
            </div>
            <div className="text-xs sm:text-sm text-[#2B1D14] space-y-3 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#DDD0BF] pb-2">
                <span className="font-extrabold text-[#7B4D29] uppercase tracking-wider block text-[11px]">
                  Instrucciones de Aplicación Clínica (Guía INGER · Anexo 5)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EDE6DC] text-[#5C4331] border border-[#C4B5A0]">
                  Tiempo: 5 min aprox. · Máx: 15 pts
                </span>
              </div>

              {/* Explicación al Paciente */}
              <div className="p-3 bg-white rounded-xl border border-[#DDD0BF] shadow-2xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#691C32] block">
                  Explicación al Paciente:
                </span>
                <p className="leading-relaxed text-[#2B1D14]">
                  Vea directamente a la persona mayor, logre su atención y explíquele:{' '}
                  <strong className="text-[#3C2415]">
                    «Le voy a hacer algunas preguntas para evaluar su estado afectivo, tome en cuenta únicamente cómo se ha sentido durante la última semana, por favor responda con Sí o No. Si existe algún comentario u observación que desee agregar, lo puede mencionar con toda confianza al final de las preguntas».
                  </strong>
                </p>
              </div>

              <p className="text-[11px] text-[#6A5648] pt-0.5">
                Puntuación: 0 a 4 puntos = Normal; 5 o más puntos = Presencia de síntomas depresivos.
              </p>
            </div>
          </div>
        </section>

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
      <footer className="fixed bottom-0 left-0 right-0 bg-[#FFFFFF] border-t-2 border-[#8D5B36] shadow-2xl z-40">
        {/* Barra de progreso de diligenciamiento */}
        <div className="w-full bg-[#E5DCCF] h-1.5" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100}>
          <div
            className="bg-[#15803D] h-1.5 transition-all duration-300"
            style={{ width: `${porcentaje}%` }}
          />
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Métrica de Avance */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-[#5C4331] tracking-wider">
                Avance de evaluación
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#2B1D14]">
                {totalRespondidas} de {totalPreguntas} preguntas
                <span className="font-normal text-[#5C4331] ml-1.5 hidden sm:inline">
                  · {todasRespondidas ? 'Completo para guardar' : `${totalPreguntas - totalRespondidas} pendientes`}
                </span>
              </span>
            </div>
          </div>

          {/* Puntaje en vivo */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 bg-[#FAF7F2] rounded-xl border border-[#DDD0BF]">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-[#5C4331] tracking-wider">
                Puntaje GDS
              </span>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black text-[#2B1D14]">
                  {puntajeEnVivo} <span className="text-xs font-semibold text-[#5C4331]">/ 15 pts</span>
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                    categoriaEnVivo === 'SINTOMAS_DEPRESIVOS'
                      ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
                      : 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]'
                  }`}
                >
                  {categoriaEnVivo === 'SINTOMAS_DEPRESIVOS' ? 'Síntomas Depresivos' : 'Normal'}
                </span>
              </div>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReiniciar}
              title="Restablecer todas las respuestas"
              className="tap-target px-3 sm:px-4 py-2 rounded-xl border border-[#C4B5A0] bg-[#FAF7F2] text-[#5C4331] hover:bg-[#EFE8DC] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restablecer</span>
            </button>

            <button
              type="button"
              onClick={ejecutarGuardado}
              disabled={!todasRespondidas || cargando}
              className={`tap-target px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                todasRespondidas && !cargando
                  ? 'bg-[#3C2415] hover:bg-[#2B1D14] text-white ring-2 ring-[#B38E5D]/50 hover:shadow-lg'
                  : 'bg-[#E5DCCF] text-[#8C7A6B] cursor-not-allowed border border-[#D5C7B5]'
              }`}
            >
              {cargando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Guardando...</span>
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
      </footer>

      {/* Modal de Reporte e Impresión */}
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
