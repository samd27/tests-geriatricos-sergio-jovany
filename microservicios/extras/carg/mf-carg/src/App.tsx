import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import {
  HistorialItem,
  PacienteDemografico,
  PreviewResponse,
  RespuestaItem,
} from './types/carg.types';
import { CATALOGO_PREGUNTAS_CARG, COMORBILIDADES_LISTA } from './data/catalogoPreguntasCarg';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { BottomActionBar } from './components/BottomActionBar';
import { CriterioCard } from './components/CriterioCard';
import { CronometroMarchaCard } from './components/CronometroMarchaCard';
import { MiniCogCard } from './components/MiniCogCard';
import { ComorbilidadesCard } from './components/ComorbilidadesCard';
import { DatosPacienteCard } from './components/DatosPacienteCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { encolarEvaluacion, rastrearOperacion, obtenerHistorial, obtenerDetalle } from './services/cargService';
import { PacienteService } from './services/pacienteService';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial' | 'evaluacion';
  modoInicial?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idPaciente: propPaciente,
  idGeriatra: propGeriatra,
  token: propToken,
  modo = 'form',
  modoInicial,
}) => {
  // Extracción de parámetros de contexto (props, URL search o Hash del Shell)
  const [idPaciente, setIdPaciente] = useState<string>(() => {
    if (propPaciente) return propPaciente;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('idPaciente')) return searchParams.get('idPaciente')!;
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 3 && (pathParts[1] === 'form' || pathParts[0] === 'carg')) {
      return pathParts[3] || pathParts[2] || (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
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

  // Limpieza inmediata del token de la URL (query/hash) contra fugas en historial y Referer
  useEffect(() => {
    if (typeof window !== 'undefined') {
      let urlChanged = false;
      const url = new URL(window.location.href);
      if (url.searchParams.has('token')) {
        url.searchParams.delete('token');
        urlChanged = true;
      }
      if (window.location.hash.includes('codigo=')) {
        url.hash = '';
        urlChanged = true;
      }
      if (urlChanged) {
        window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : ''));
      }
    }
  }, []);

  const pacienteFinal = idPaciente && idPaciente.trim().length > 0 ? idPaciente.trim() : (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
  const geriatraFinal = idGeriatra && idGeriatra.trim().length > 0 ? idGeriatra.trim() : (process.env.NODE_ENV !== 'production' ? 'G-010' : '');

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Datos demográficos
  const [nombrePaciente, setNombrePaciente] = useState<string>('Juan Pérez González');
  const [edadPaciente, setEdadPaciente] = useState<number>(76);
  const [sexoPaciente, setSexoPaciente] = useState<string>('Masculino');
  const [fechaEvaluacion, setFechaEvaluacion] = useState<string>(fechaHoy);

  // Estado del formulario CARG
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [notasMap, setNotasMap] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  // Especiales: Tiempo marcha y Mini-Cog
  const [tiempoMarcha, setTiempoMarcha] = useState<number>(0);
  const [palabrasRecordadas, setPalabrasRecordadas] = useState<number>(3);
  const [relojPuntos, setRelojPuntos] = useState<number>(2);

  // Control de vistas
  const modoEfectivo = modoInicial || modo;
  const [vista, setVista] = useState<'form' | 'historial'>(
    modoEfectivo === 'historial' ? 'historial' : 'form'
  );
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    modoEfectivo === 'historial' ? 'shell' : 'test'
  );
  const [enviando, setEnviando] = useState<boolean>(false);
  const [modalResumen, setModalResumen] = useState<PreviewResponse | null>(null);
  const [modalAbierto, setModalAbierto] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | undefined>(undefined);
  const [folioGuardado, setFolioGuardado] = useState<string | undefined>(undefined);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | undefined>(undefined);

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
    setTiempoMarcha(0);
    setPalabrasRecordadas(3);
    setRelojPuntos(2);
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setOrigenHistorial('test');
    setVista('form');
  };

  // Precargar expediente demográfico
  useEffect(() => {
    let cancelado = false;
    if (pacienteFinal) {
      PacienteService.obtenerPaciente(pacienteFinal, token)
        .then((datos) => {
          if (!cancelado && datos) {
            if (datos.nombreCompleto) {
              setNombrePaciente(datos.nombreCompleto);
            }
            if (datos.edad) {
              setEdadPaciente(datos.edad);
            }
            if (datos.sexo) {
              setSexoPaciente(datos.sexo);
            }
            toast.info(`Expediente precargado: ${datos.nombreCompleto}`, {
              description: `Edad: ${datos.edad} años · Sexo: ${datos.sexo}`,
              duration: 3500,
            });
          }
        })
        .catch(() => {});
    }
    return () => {
      cancelado = true;
    };
  }, [pacienteFinal]);

  // Manejador de respuestas
  const handleSeleccionarRespuesta = (key: string, valor: number) => {
    setRespuestasMap((prev) => ({
      ...prev,
      [key]: valor,
    }));
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
    }
  };

  const handleCambiarNota = (key: string, nota: string) => {
    setNotasMap((prev) => ({
      ...prev,
      [key]: nota,
    }));
  };

  // Preguntas estándar de catálogo (excluyendo especiales que tienen cards dedicadas)
  const preguntasEstandar = useMemo(() => {
    return CATALOGO_PREGUNTAS_CARG.filter(
      (p) => p.tipo !== 'special_marcha' && p.tipo !== 'special_minicog'
    );
  }, []);

  // Progreso
  const totalCriterios = preguntasEstandar.length + 2; // +1 por marcha, +1 por Mini-Cog
  const criteriosRespondidos = useMemo(() => {
    let cont = 0;
    for (const p of preguntasEstandar) {
      if (respuestasMap[p.id] !== undefined) {
        cont++;
      }
    }
    if (tiempoMarcha > 0) cont++;
    if (palabrasRecordadas !== undefined && relojPuntos !== undefined) cont++;
    return cont;
  }, [preguntasEstandar, respuestasMap, tiempoMarcha, palabrasRecordadas, relojPuntos]);

  const todasRespondidas = criteriosRespondidos >= totalCriterios;

  // Cálculo en vivo de dominios comprometidos
  const { dominiosComprometidos, nivelRiesgoVivo } = useMemo(() => {
    let dominios = 0;

    // 1. Caídas
    if ((respuestasMap['P1'] ?? 0) > 0) dominios++;

    // 2. Funcional
    const funcLimit =
      (respuestasMap['P2'] ?? 0) > 0 ||
      (respuestasMap['P3'] ?? 0) > 0 ||
      (respuestasMap['P4'] ?? 0) > 0 ||
      (respuestasMap['P5'] ?? 0) > 0 ||
      (respuestasMap['P6'] ?? 0) > 0 ||
      (respuestasMap['P7'] ?? 0) > 0 ||
      (respuestasMap['P8'] ?? 0) > 0 ||
      (respuestasMap['P9'] ?? 0) > 0 ||
      (respuestasMap['P10'] ?? 0) > 0 ||
      (respuestasMap['P11'] ?? 0) > 0 ||
      (respuestasMap['P12'] ?? 0) > 0;
    if (funcLimit) dominios++;

    // 3. Nutrición
    if ((respuestasMap['P20_NUTRICION'] ?? 0) > 0) dominios++;

    // 4. Marcha
    if (tiempoMarcha >= 5.0) dominios++;

    // 5. Cognitivo
    if (palabrasRecordadas + relojPuntos <= 2) dominios++;

    // 6. Afectivo
    const gds =
      (respuestasMap['P16_1'] ?? 0) +
      (respuestasMap['P16_2'] ?? 0) +
      (respuestasMap['P16_3'] ?? 0) +
      (respuestasMap['P16_4'] ?? 0) +
      (respuestasMap['P16_5'] ?? 0);
    const ans =
      (respuestasMap['P18_1'] ?? 1) +
      (respuestasMap['P18_2'] ?? 1) +
      (respuestasMap['P18_3'] ?? 1) +
      (respuestasMap['P18_4'] ?? 1);
    if (gds >= 2 || ans > 10) dominios++;

    // 7. Apoyo social
    let sumaApoyo = 0;
    for (let i = 1; i <= 8; i++) {
      sumaApoyo += respuestasMap[`P17_${i}`] ?? 4;
    }
    if (sumaApoyo < 24) dominios++;

    // 8. Sensorial
    if ((respuestasMap['P14'] ?? 0) >= 2 || (respuestasMap['P15'] ?? 0) >= 2) dominios++;

    let nivel: 'BAJO_RIESGO' | 'RIESGO_MODERADO' | 'ALTO_RIESGO' = 'BAJO_RIESGO';
    if (dominios >= 4) {
      nivel = 'ALTO_RIESGO';
    } else if (dominios >= 2) {
      nivel = 'RIESGO_MODERADO';
    }

    return { dominiosComprometidos: dominios, nivelRiesgoVivo: nivel };
  }, [respuestasMap, tiempoMarcha, palabrasRecordadas, relojPuntos]);

  const badgeClasificacion = useMemo(() => {
    switch (nivelRiesgoVivo) {
      case 'BAJO_RIESGO':
        return { texto: 'Robusto', cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]' };
      case 'RIESGO_MODERADO':
        return { texto: 'Vulnerable', cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]' };
      case 'ALTO_RIESGO':
      default:
        return { texto: 'Frágil', cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]' };
    }
  }, [nivelRiesgoVivo]);

  // Auto-llenar simulación
  const handleAutoLlenar = () => {
    const nuevoMap: Record<string, number> = {
      P1: 1, // 1 caída
      P2: 1, // limita un poco caminar
      P3: 1, // limita un poco escaleras
      P4: 0, // sin ayuda transporte
      P5: 0, // sin ayuda compras
      P6: 0, // sin ayuda comidas
      P7: 1, // ayuda ligera tareas
      P8: 0, // sin ayuda medicamentos
      P9: 0, // sin ayuda dinero
      P10: 0, // sin ayuda cama
      P11: 0, // sin ayuda vestirse
      P12: 0, // sin ayuda bañarse
      P13: 1, // pocas veces interfiere social
      P14: 1, // vista buena
      P15: 1, // audición buena
      P16_1: 0, // satisfecho: sí
      P16_2: 0, // aburre: no
      P16_3: 0, // desamparado: no
      P16_4: 0, // prefiere casa: no
      P16_5: 0, // inútil: no
      P17_1: 4,
      P17_2: 5,
      P17_3: 4,
      P17_4: 4,
      P17_5: 4,
      P17_6: 4,
      P17_7: 4,
      P17_8: 5,
      P18_1: 1,
      P18_2: 2,
      P18_3: 2,
      P18_4: 1,
      P20_NUTRICION: 1, // entre 1 y 3 kg
    };

    // Comorbilidades
    COMORBILIDADES_LISTA.forEach((c) => {
      nuevoMap[`P19_${c.id}`] = c.id === 5 ? 1 : 0; // hipertensión
      nuevoMap[`P19_${c.id}_INT`] = c.id === 5 ? 2 : 1;
    });

    setRespuestasMap(nuevoMap);
    setTiempoMarcha(4.5);
    setPalabrasRecordadas(3);
    setRelojPuntos(2);
    setIdTestGuardado(undefined);
    toast.success('Evaluación CARG autocompletada para prueba rápida');
  };

  // Guardar / Encolar evaluación
  const handleGuardar = async () => {
    if (!todasRespondidas) {
      toast.warning('Complete todos los reactivos antes de guardar.');
      return;
    }

    setEnviando(true);
    const listaRespuestas: RespuestaItem[] = [];

    // Empaquetar respuestas estándar
    Object.entries(respuestasMap).forEach(([k, v]) => {
      listaRespuestas.push({
        seccion: k,
        valor: v,
        nota: notasMap[k] || null,
      });
    });

    // Marcha y Mini-Cog
    listaRespuestas.push({
      seccion: 'P21_MARCHA',
      valor: tiempoMarcha,
      nota: notasMap['P21_MARCHA'] || null,
    });
    listaRespuestas.push({
      seccion: 'P22_PALABRAS',
      valor: palabrasRecordadas,
    });
    listaRespuestas.push({
      seccion: 'P22_RELOJ',
      valor: relojPuntos,
    });

    const payload = {
      idPaciente: pacienteFinal,
      idGeriatra: geriatraFinal,
      fechaCreacion: fechaEvaluacion,
      edad: edadPaciente,
      observaciones: observaciones.trim() || undefined,
      respuestas: listaRespuestas,
    };

    try {
      const resp = await encolarEvaluacion(payload, token);
      setModalResumen(resp.analisis);
      setModalAbierto(true);

      // Rastreo asíncrono
      if (resp.operation_id) {
        let intentos = 0;
        const intervalo = setInterval(async () => {
          intentos++;
          try {
            const track = await rastrearOperacion(resp.operation_id, token);
            if (track.status === 'done' && track.idTest) {
              clearInterval(intervalo);
              setIdTestGuardado(track.idTest);
              setFolioGuardado(track.folio);
              setNumeroEvaluacionGuardado(track.numeroEvaluacion);
              toast.success(`Evaluación CARG guardada con éxito (Folio: ${track.folio || track.idTest})`);
            } else if (track.status === 'failed' || intentos >= 15) {
              clearInterval(intervalo);
              if (track.status === 'failed') {
                toast.error(`Error al procesar: ${track.error || 'Fallo desconocido'}`);
              }
            }
          } catch (_) {
            if (intentos >= 15) clearInterval(intervalo);
          }
        }, 800);
      }
    } catch (err: any) {
      toast.error(`Error al guardar: ${err.message || 'Fallo de red'}`);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans">
      <Toaster position="top-right" richColors />

      {vista === 'historial' ? (
        <HistorialView
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          token={token}
          nombrePaciente={nombrePaciente}
          edadPaciente={edadPaciente}
          nombreInstrumento="Historial: Evaluación Geriátrica Práctica (CARG)"
          dominioTexto="Oncogeriatría · Registro Longitudinal CARG / ASCO / SIOG"
          descripcionTest="evaluaciones geriátricas prácticas CARG"
          origen={origenHistorial}
          obtenerHistorial={obtenerHistorial}
          obtenerDetalle={obtenerDetalle}
          onNuevaEvaluacion={handleNuevaEvaluacion}
          onVolver={handleVolverAEvaluacion}
        />
      ) : (
        <>
          <HeaderEvaluacion
            idPaciente={pacienteFinal}
            idGeriatra={geriatraFinal}
            fecha={fechaEvaluacion}
            nombrePaciente={nombrePaciente}
            edadPaciente={edadPaciente}
            nombreInstrumento="Evaluación Geriátrica Práctica (CARG)"
            anexoTexto="ASCO · CARG · SIOG · Oncogeriatría y Valoración Multidimensional"
            cargando={enviando}
            onVerHistorial={() => handleVerHistorial('test')}
            onAutoLlenar={handleAutoLlenar}
          />

          <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-28 w-full flex-1">
            {/* Banner de confirmación post-guardado */}
            {idTestGuardado && (
              <div className="mb-5 p-4 rounded-xl bg-[#F0FDF4] border-2 border-[#BBF7D0] flex items-center justify-between gap-3 shadow-xs animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                    &#10003;
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#166534]">
                      Evaluación CARG Registrada Exitosamente
                    </h3>
                    <p className="text-xs text-[#15803D]">
                      Folio: <strong className="font-mono">{folioGuardado || idTestGuardado}</strong>
                      {numeroEvaluacionGuardado ? ` · Evaluación #${numeroEvaluacionGuardado}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalAbierto(true)}
                  className="tap-target px-3.5 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-xs font-bold transition-all shadow-xs"
                >
                  Ver Resumen
                </button>
              </div>
            )}

            {/* Tarjeta de Datos Demográficos del Paciente */}
            <DatosPacienteCard
              idPaciente={pacienteFinal}
              nombre={nombrePaciente}
              edad={edadPaciente}
              sexo={sexoPaciente}
              fecha={fechaEvaluacion}
              onCambiarNombre={setNombrePaciente}
              onCambiarEdad={setEdadPaciente}
              onCambiarSexo={setSexoPaciente}
              onCambiarFecha={setFechaEvaluacion}
            />

            {/* SECCIÓN 1: Formulario Paciente / Cuidador (Preguntas 1 a 18) */}
            <div className="mb-6">
              <div className="mb-3 pb-1 border-b-2 border-[#DDD0BF] flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#3C2415] tracking-tight">
                  Sección 1: Completada por el Paciente o Cuidador
                </h2>
                <span className="text-xs font-bold text-[#7B4D29] bg-[#EFE8DC] px-2.5 py-0.5 rounded-full">
                  Páginas 1 - 3
                </span>
              </div>

              <div className="space-y-4">
                {preguntasEstandar
                  .filter((p) => p.bloque === 'paciente')
                  .map((pregunta) => (
                    <CriterioCard
                      key={pregunta.id}
                      pregunta={pregunta}
                      valorSeleccionado={respuestasMap[pregunta.id]}
                      nota={notasMap[pregunta.id]}
                      onSeleccionar={(v) => handleSeleccionarRespuesta(pregunta.id, v)}
                      onCambiarNota={(n) => handleCambiarNota(pregunta.id, n)}
                    />
                  ))}
              </div>
            </div>

            {/* SECCIÓN 2: Comorbilidades Médicas (Pregunta 19) */}
            <div className="mb-6">
              <ComorbilidadesCard
                respuestas={respuestasMap}
                onSeleccionar={handleSeleccionarRespuesta}
              />
            </div>

            {/* SECCIÓN 3: Formulario Completado por el Proveedor (Preguntas 20 a 22) */}
            <div className="mb-6">
              <div className="mb-3 pb-1 border-b-2 border-[#DDD0BF] flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#3C2415] tracking-tight">
                  Sección 2: A completar por el Proveedor Clínico
                </h2>
                <span className="text-xs font-bold text-[#7B4D29] bg-[#EFE8DC] px-2.5 py-0.5 rounded-full">
                  Páginas 4 - 5
                </span>
              </div>

              <div className="space-y-4">
                {/* Pregunta 20: Nutrición */}
                {preguntasEstandar
                  .filter((p) => p.id === 'P20_NUTRICION')
                  .map((pregunta) => (
                    <CriterioCard
                      key={pregunta.id}
                      pregunta={pregunta}
                      valorSeleccionado={respuestasMap[pregunta.id]}
                      nota={notasMap[pregunta.id]}
                      onSeleccionar={(v) => handleSeleccionarRespuesta(pregunta.id, v)}
                      onCambiarNota={(n) => handleCambiarNota(pregunta.id, n)}
                    />
                  ))}

                {/* Pregunta 21: Marcha con cronómetro interactivo */}
                <CronometroMarchaCard
                  tiempoSegundos={tiempoMarcha}
                  onCambiarTiempo={setTiempoMarcha}
                  nota={notasMap['P21_MARCHA']}
                  onCambiarNota={(n) => handleCambiarNota('P21_MARCHA', n)}
                />

                {/* Pregunta 22: Mini-Cog */}
                <MiniCogCard
                  palabrasRecordadas={palabrasRecordadas}
                  relojPuntos={relojPuntos}
                  onCambiarPalabras={setPalabrasRecordadas}
                  onCambiarReloj={setRelojPuntos}
                />
              </div>
            </div>

            {/* Observaciones generales de consulta */}
            <article className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] hover:border-[#8D5B36] transition-all shadow-sm mb-6">
              <label htmlFor="observaciones-carg" className="block text-xs font-extrabold uppercase tracking-wider text-[#5C4331] mb-1.5">
                Observaciones Clínicas Generales / Plan Terapéutico CARG
              </label>
              <textarea
                id="observaciones-carg"
                rows={3}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value.slice(0, 2000))}
                placeholder="Anotaciones médicas, ajuste previsto de quimioterapia o requerimientos de soporte nutricional/social..."
                className="w-full px-3 py-2 text-sm border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] focus:border-[#691C32] outline-none"
                maxLength={2000}
              />
            </article>
          </main>

          {/* Barra inferior fija */}
          <BottomActionBar
            itemsRespondidos={criteriosRespondidos}
            totalCriterios={totalCriterios}
            puntuacionTotal={dominiosComprometidos}
            maxPuntos={8}
            unidadPuntaje="dominios"
            nombreItem="reactivos"
            todasRespondidas={todasRespondidas}
            enviando={enviando}
            idTestGuardado={idTestGuardado}
            badgeClasificacion={badgeClasificacion}
            onReiniciar={handleNuevaEvaluacion}
            onGuardar={handleGuardar}
            textoBotonGuardar="Guardar Evaluación CARG"
          />

          {/* Modal de Resultados */}
          {modalAbierto && modalResumen && (
            <ResumenModal
              analisis={modalResumen}
              idTest={idTestGuardado}
              folio={folioGuardado}
              numeroEvaluacion={numeroEvaluacionGuardado}
              idPaciente={pacienteFinal}
              idGeriatra={geriatraFinal}
              onCerrar={() => setModalAbierto(false)}
              onVerHistorial={() => {
                setModalAbierto(false);
                handleVerHistorial('modal');
              }}
              onNueva={handleNuevaEvaluacion}
            />
          )}
        </>
      )}
    </div>
  );
};
