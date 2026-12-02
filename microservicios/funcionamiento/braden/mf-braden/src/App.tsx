import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import {
  HistorialItem,
  PacienteMockData,
  PreviewResponse,
  RespuestaItem,
} from './types/braden.types';
import { CATALOGO_CRITERIOS_BRADEN } from './data/catalogoCriterios';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { CriterioCard } from './components/CriterioCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { encolarEvaluacion, rastrearOperacion } from './services/bradenService';
import { PacienteService } from './services/pacienteService';
import { Send, CheckCircle2, RotateCcw, FileText, Loader2 } from 'lucide-react';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial' | 'evaluacion';
}

export const App: React.FC<AppProps> = ({
  idPaciente: propPaciente,
  idGeriatra: propGeriatra,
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

  // Estado del formulario
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [notasMap, setNotasMap] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');
  const [edad, setEdad] = useState<number>(78);

  // Datos precargados del paciente
  const [pacienteInfo, setPacienteInfo] = useState<PacienteMockData | null>(null);
  const [cargandoPaciente, setCargandoPaciente] = useState<boolean>(false);

  // Estados de control de UI
  const [vista, setVista] = useState<'form' | 'historial'>(
    modo === 'historial' ? 'historial' : 'form'
  );
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    modo === 'historial' ? 'shell' : 'test'
  );
  const [enviando, setEnviando] = useState<boolean>(false);
  const [modalResumen, setModalResumen] = useState<PreviewResponse | null>(null);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | undefined>(undefined);
  const [folioGuardado, setFolioGuardado] = useState<string | undefined>(undefined);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | undefined>(undefined);
  const [idOperacionGuardada, setIdOperacionGuardada] = useState<string>('');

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
    setModalResumen(null);
    setRespuestasMap({});
    setNotasMap({});
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setOrigenHistorial('test');
    setVista('form');
  };

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Cargar datos demográficos iniciales del mock de pacientes
  useEffect(() => {
    let cancelado = false;
    if (pacienteFinal) {
      setCargandoPaciente(true);
      PacienteService.obtenerPaciente(pacienteFinal, token)
        .then((datos) => {
          if (!cancelado && datos) {
            setPacienteInfo(datos);
            if (datos.edad) {
              setEdad(datos.edad);
            }
            toast.info(`Expediente precargado: ${datos.nombres} ${datos.apellidoPaterno}`, {
              description: `Edad: ${datos.edad} años. Corte etario ajustado automáticamente.`,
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
  }, [idPaciente, token]);

  // Total de apartados respondidos (0 a 6)
  const totalCriterios = CATALOGO_CRITERIOS_BRADEN.length;
  const itemsRespondidos = useMemo(() => {
    let count = 0;
    CATALOGO_CRITERIOS_BRADEN.forEach((c) => {
      if (respuestasMap[c.id] !== undefined) count++;
    });
    return count;
  }, [respuestasMap]);

  const todasRespondidas = itemsRespondidos === totalCriterios;
  const porcentaje = Math.round((itemsRespondidos / totalCriterios) * 100);

  // Cálculo en vivo de la puntuación acumulada
  const puntuacionTotal = useMemo(() => {
    let total = 0;
    CATALOGO_CRITERIOS_BRADEN.forEach((c) => {
      if (respuestasMap[c.id] !== undefined) {
        total += respuestasMap[c.id];
      }
    });
    return total;
  }, [respuestasMap]);

  // Clasificación diagnóstica en tiempo real
  const badgeClasificacion = useMemo(() => {
    if (itemsRespondidos === 0) {
      return { cls: 'bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]', texto: 'Sin responder' };
    }
    if (puntuacionTotal <= 12) {
      return { cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]', texto: 'Alto Riesgo (≤ 12)' };
    }
    if (puntuacionTotal <= 14) {
      return { cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]', texto: 'Riesgo Medio (13-14)' };
    }
    const esBajo = edad >= 75 ? puntuacionTotal <= 18 : puntuacionTotal <= 16;
    if (esBajo) {
      return { cls: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]', texto: 'Riesgo Bajo' };
    }
    return { cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]', texto: 'Sin Riesgo' };
  }, [itemsRespondidos, puntuacionTotal, edad]);

  // Manejadores de cambios
  const handleSelectOpcion = (criterioId: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setRespuestasMap((prev) => ({
      ...prev,
      [criterioId]: valor,
    }));
  };

  const handleNotaChange = (criterioId: string, nota: string) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setNotasMap((prev) => ({
      ...prev,
      [criterioId]: nota,
    }));
  };

  // Autocompletar simulación clínica
  const handleAutoLlenar = () => {
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    setRespuestasMap({
      PERCEPCION_SENSORIAL: 3, // Ligeramente limitada (3 pts)
      EXPOSICION_HUMEDAD: 2,   // A menudo húmeda (2 pts)
      ACTIVIDAD: 2,            // En silla (2 pts)
      MOVILIDAD: 2,            // Muy limitada (2 pts)
      NUTRICION: 2,            // Probablemente inadecuada (2 pts)
      ROCE_PELIGRO_LESIONES: 2, // Problema potencial (2 pts)
    });
    setNotasMap({
      EXPOSICION_HUMEDAD: 'Incontinencia urinaria funcional',
      ROCE_PELIGRO_LESIONES: 'Resbalamiento en sillón geriátrico',
    });
    setObservaciones(
      'Paciente geriátrico con fragilidad moderada. Se prescribe colchón SEMP viscoelástico y protección hidrocelular en prominencias óseas.'
    );
    toast.success('Formulario completado con caso clínico simulado (Riesgo Medio: 13 pts)');
  };

  // Restablecer formulario
  const handleReiniciar = () => {
    if (
      !idTestGuardado &&
      itemsRespondidos > 0 &&
      !window.confirm('¿Desea restablecer todas las respuestas de la Escala de Braden?')
    ) {
      return;
    }
    setRespuestasMap({});
    setNotasMap({});
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    toast.info('Formulario restablecido');
  };

  // Guardar evaluación clínica
  const handleGuardarEvaluacion = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (!todasRespondidas) {
      for (const c of CATALOGO_CRITERIOS_BRADEN) {
        if (respuestasMap[c.id] === undefined) {
          toast.error(`Falta responder el criterio ${c.numero}: ${c.titulo}`);
          return;
        }
      }
      return;
    }

    try {
      setEnviando(true);
      const listaRespuestas: RespuestaItem[] = CATALOGO_CRITERIOS_BRADEN.map((c) => ({
        seccion: c.id,
        valor: respuestasMap[c.id],
        nota: notasMap[c.id] ? notasMap[c.id].trim() : undefined,
      }));

      const resp = await encolarEvaluacion(
        pacienteFinal,
        listaRespuestas,
        edad,
        observaciones.trim() || undefined,
        token
      );

      const opId = resp.idOperacion;
      const analisis = resp.analisis;
      setIdOperacionGuardada(opId);

      toast.success('Evaluación de Braden registrada y encolada con éxito');

      // Espera inicial de procesamiento asíncrono
      await new Promise((res) => setTimeout(res, 350));

      let completado = false;
      let intentos = 0;
      const maxIntentos = 20;

      while (!completado && intentos < maxIntentos) {
        intentos++;
        try {
          const track = await rastrearOperacion(opId, token);
          if (track.estado === 'done') {
            completado = true;
            if (track.idTest) {
              setIdTestGuardado(track.idTest);
            }
            if (track.folio) {
              setFolioGuardado(track.folio);
            }
            if (track.numeroEvaluacion) {
              setNumeroEvaluacionGuardado(track.numeroEvaluacion);
            }
            break;
          } else if (track.estado === 'failed') {
            break;
          }
        } catch {
          // Reintentar en siguiente ciclo
        }
        await new Promise((res) => setTimeout(res, 400));
      }

      if (analisis) {
        setModalResumen(analisis);
        setModalAbierto(true);
      }
    } catch (error: any) {
      console.error('Error al guardar evaluación Braden:', error);
      toast.error(error.message || 'No fue posible guardar la evaluación');
    } finally {
      setEnviando(false);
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
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      <Toaster position="top-right" richColors />

      {/* Cabecera institucional oficial INGER / EC0964 */}
      <HeaderEvaluacion
        idPaciente={pacienteFinal}
        idGeriatra={geriatraFinal}
        fecha={fechaHoy}
        nombrePaciente={
          pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
        }
        edadPaciente={pacienteInfo?.edad}
        edad={edad}
        onCambiarEdad={setEdad}
        totalRespondidas={itemsRespondidos}
        totalPreguntas={totalCriterios}
        puntuacionActual={puntuacionTotal}
        cargando={enviando}
        onVerHistorial={() => handleVerHistorial('test')}
        onAutoLlenar={handleAutoLlenar}
      />

      {/* Contenido principal del formulario */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 pb-32 space-y-5">
        {/* Banner de Éxito cuando ya se guardó */}
        {idTestGuardado && (
          <section className="p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn">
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
            <div className="flex items-center gap-2">
              {modalResumen && (
                <button
                  type="button"
                  onClick={() => setModalAbierto(true)}
                  className="tap-target px-3 py-1.5 bg-white border border-[#BBF7D0] hover:bg-[#F0FDF4] text-[#166534] rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                >
                  Ver Resumen
                </button>
              )}
            </div>
          </section>
        )}

        {/* Banner descriptivo del instrumento */}
        <section className="bg-[#FAF7F2] p-4 rounded-xl border-2 border-[#DDD0BF] text-xs sm:text-sm text-[#5C4331] leading-relaxed shadow-sm">
          <p>
            La <strong>Escala de Braden (Anexo 17 · INGER)</strong> es el instrumento de referencia clínica para valorar y estratificar el riesgo de desarrollar úlceras por presión (UPP) en la persona mayor. Evalúa 6 criterios fundamentales: percepción sensorial, exposición a la humedad, actividad, movilidad, nutrición y roce/peligro de lesiones. Una menor puntuación indica un mayor riesgo de deterioro cutáneo.
          </p>
        </section>

        {/* Bloque de los 6 Criterios Clínicos */}
        <div className="space-y-4">
          {CATALOGO_CRITERIOS_BRADEN.map((criterio) => (
            <CriterioCard
              key={criterio.id}
              criterio={criterio}
              valorSeleccionado={respuestasMap[criterio.id]}
              nota={notasMap[criterio.id]}
              onSeleccionar={(val) => handleSelectOpcion(criterio.id, val)}
              onCambiarNota={(nota) => handleNotaChange(criterio.id, nota)}
            />
          ))}
        </div>

        {/* Observaciones generales de la consulta */}
        <section className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] transition-all hover:border-[#8D5B36] shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-[#7B4D29]" />
            <h3 className="text-sm sm:text-base font-bold text-[#2B1D14]">
              Observaciones Clínicas y Plan de Prevención (Opcional)
            </h3>
          </div>
          <p className="text-xs text-[#5C4331] mb-2">
            Medidas complementarias de prevención, apósitos recomendados, horario de cambios posturales o indicaciones al cuidador.
          </p>
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value.slice(0, 255))}
            placeholder="Anotaciones globales de prevención de úlceras por presión..."
            rows={3}
            maxLength={255}
            className="w-full px-3 py-2 text-base border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#8C7A6B] focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
          />
          <div className="flex justify-end mt-1">
            <span
              className={`text-[11px] font-semibold tabular-nums ${observaciones.length >= 240 ? 'text-[#B91C1C] font-bold' : 'text-[#8C7A6B]'
                }`}
            >
              {observaciones.length}/255
            </span>
          </div>
        </section>
      </main>

      {/* Barra de acción fija inferior con estilo institucional y barra de progreso */}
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
          aria-label="Progreso de la evaluación de Braden"
        >
          <div
            className={`h-full transition-all duration-300 ease-out ${todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
              }`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>

        <div className="max-w-5xl mx-auto px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
          {/* Indicadores de avance clínico y puntaje */}
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] block">
                Avance de Evaluación
              </span>
              <div className="text-xs sm:text-sm font-bold text-[#2B1D14] flex items-center gap-1.5 flex-wrap mt-0.5">
                <span>{itemsRespondidos} de {totalCriterios} criterios</span>
                <span className="text-[#8C7A6B]">·</span>
                <span className="text-xs font-semibold text-[#5C4331]">
                  {todasRespondidas
                    ? 'Completo para guardar'
                    : `${totalCriterios - itemsRespondidos} pendiente${totalCriterios - itemsRespondidos > 1 ? 's' : ''
                    }`}
                </span>
              </div>
            </div>

            {/* Puntaje acumulado en vivo */}
            <div className="hidden sm:flex items-center gap-2.5 pl-4 border-l-2 border-[#DDD0BF]">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B4D29]">Puntaje</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-extrabold text-[#2B1D14] tabular-nums">
                    {puntuacionTotal}
                  </span>
                  <span className="text-xs font-semibold text-[#5C4331]">/ 23 pts</span>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${badgeClasificacion.cls}`}>
                {badgeClasificacion.texto}
              </span>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReiniciar}
              disabled={enviando}
              className="tap-target px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#F3ECE1] border-2 border-[#DDD0BF] text-[#3C2415] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-xs disabled:opacity-50"
              title="Restablecer respuestas"
            >
              <RotateCcw className="w-4 h-4 text-[#7B4D29]" />
              <span className="hidden md:inline">Restablecer</span>
            </button>

            <button
              type="button"
              onClick={handleGuardarEvaluacion}
              disabled={enviando || !todasRespondidas || Boolean(idTestGuardado)}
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
                  : 'Responda los 6 criterios para guardar'
              }
            >
              {enviando ? (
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

      {/* Modal de resumen y resultado diagnóstico */}
      {modalAbierto && modalResumen && (
        <ResumenModal
          analisis={modalResumen}
          idOperacion={idOperacionGuardada}
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          idTest={idTestGuardado}
          folio={folioGuardado}
          numeroEvaluacion={numeroEvaluacionGuardado}
          onCerrar={() => setModalAbierto(false)}
          onVerHistorial={() => handleVerHistorial('modal')}
          onNueva={handleNuevaEvaluacion}
        />
      )}
    </div>
  );
};

export default App;
