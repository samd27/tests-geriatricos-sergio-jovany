import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { CheckCircle2, HeartHandshake, Info, Users } from 'lucide-react';
import {
  PacienteDemografico,
  PreviewResponse,
  PreguntaDiazVeigaConfig,
  RespuestaItem,
} from './types/diazVeiga.types';
import { CATALOGO_PREGUNTAS_DIAZ_VEIGA } from './data/catalogoPreguntasDiazVeiga';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { BottomActionBar } from './components/BottomActionBar';
import { CriterioCard } from './components/CriterioCard';
import { DatosPacienteCard } from './components/DatosPacienteCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { encolarEvaluacion, rastrearOperacion, obtenerHistorial, obtenerDetalle } from './services/diazVeigaService';
import { PacienteService } from './services/pacienteService';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial' | 'evaluacion';
}

interface RedEvaluacionConfig {
  bloque: 'Cónyuge' | 'Hijos' | 'Familiares próximos' | 'Amigos';
  claveIdentificacion: 'P1' | 'P2' | 'P3' | 'P4';
  numeroPuente: number;
  tituloSubBloque: string;
  subReactivosPrefijo: string;
  esActiva: (respuestas: Record<string, number>) => boolean;
}

const REDES_EVALUACION: RedEvaluacionConfig[] = [
  {
    bloque: 'Cónyuge',
    claveIdentificacion: 'P1',
    numeroPuente: 1,
    tituloSubBloque: 'Análisis de la Relación: Cónyuge',
    subReactivosPrefijo: '1',
    esActiva: (respuestas) => respuestas['P1'] === 1,
  },
  {
    bloque: 'Hijos',
    claveIdentificacion: 'P2',
    numeroPuente: 2,
    tituloSubBloque: 'Análisis de la Relación: Hijos',
    subReactivosPrefijo: '2',
    esActiva: (respuestas) => respuestas['P2'] === 1,
  },
  {
    bloque: 'Familiares próximos',
    claveIdentificacion: 'P3',
    numeroPuente: 3,
    tituloSubBloque: 'Análisis de la Relación: Familiares Próximos',
    subReactivosPrefijo: '3',
    esActiva: (respuestas) => respuestas['P3'] === 1,
  },
  {
    bloque: 'Amigos',
    claveIdentificacion: 'P4',
    numeroPuente: 4,
    tituloSubBloque: 'Análisis de la Relación: Amigos',
    subReactivosPrefijo: '4',
    esActiva: (respuestas) => respuestas['P4'] === 1,
  },
];

export const App: React.FC<AppProps> = ({
  idPaciente: propPaciente,
  idGeriatra: propGeriatra,
  token: propToken,
  modo = 'form',
}) => {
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

  const pacienteFinal = idPaciente && idPaciente.trim().length > 0 ? idPaciente.trim() : (process.env.NODE_ENV !== 'production' ? 'P-001' : '');
  const geriatraFinal = idGeriatra && idGeriatra.trim().length > 0 ? idGeriatra.trim() : (process.env.NODE_ENV !== 'production' ? 'G-010' : '');

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [nombrePaciente, setNombrePaciente] = useState<string>('Juan Pérez González');
  const [edadPaciente, setEdadPaciente] = useState<number>(76);
  const [sexoPaciente, setSexoPaciente] = useState<string>('Masculino');
  const [fechaEvaluacion, setFechaEvaluacion] = useState<string>(fechaHoy);

  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [notasMap, setNotasMap] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');
  const [edad, setEdad] = useState<number>(76);
  const [, setPacienteInfo] = useState<PacienteDemografico | null>(null);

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

  useEffect(() => {
    let cancelado = false;
    if (pacienteFinal) {
      PacienteService.obtenerPaciente(pacienteFinal, token)
        .then((datos) => {
          if (!cancelado && datos) {
            setPacienteInfo(datos);
            if (datos.nombreCompleto) setNombrePaciente(datos.nombreCompleto);
            if (datos.edad) {
              setEdadPaciente(datos.edad);
              setEdad(datos.edad);
            }
            if (datos.sexo) setSexoPaciente(datos.sexo);
            toast.info(`Expediente precargado: ${datos.nombreCompleto}`, {
              description: `Edad: ${datos.edad} años.`,
              duration: 3500,
            });
          }
        })
        .catch(() => { });
    }
    return () => {
      cancelado = true;
    };
  }, [pacienteFinal]);

  const preguntasVisibles = useMemo(() => {
    return CATALOGO_PREGUNTAS_DIAZ_VEIGA.filter((p) => {
      if (p.condicionVisible) {
        return p.condicionVisible(respuestasMap);
      }
      return true;
    });
  }, [respuestasMap]);

  const catalogoPorId = useMemo(() => {
    const map: Record<string, PreguntaDiazVeigaConfig> = {};
    CATALOGO_PREGUNTAS_DIAZ_VEIGA.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, []);

  const preguntasPorBloque = useMemo(() => {
    const map: Record<string, PreguntaDiazVeigaConfig[]> = {};
    CATALOGO_PREGUNTAS_DIAZ_VEIGA.forEach((p) => {
      if (p.bloque !== 'Identificación') {
        if (!map[p.bloque]) map[p.bloque] = [];
        if (!p.condicionVisible || p.condicionVisible(respuestasMap)) {
          map[p.bloque].push(p);
        }
      }
    });
    return map;
  }, [respuestasMap]);

  const totalPreguntas = preguntasVisibles.length;

  const itemsRespondidos = useMemo(() => {
    return preguntasVisibles.reduce((acc, p) => (respuestasMap[p.id] !== undefined ? acc + 1 : acc), 0);
  }, [preguntasVisibles, respuestasMap]);

  const todasRespondidas = itemsRespondidos === totalPreguntas && totalPreguntas > 0;

  const redesActivasCalculadas = useMemo(() => {
    let count = 0;
    if (respuestasMap['P1'] === 1) count++;
    if (respuestasMap['P2'] === 1) count++;
    if (respuestasMap['P3'] === 1) count++;
    if (respuestasMap['P4'] === 1) count++;
    return count;
  }, [respuestasMap]);

  const badgeClasificacion = useMemo(() => {
    switch (redesActivasCalculadas) {
      case 4:
      case 3:
        return {
          texto: `${redesActivasCalculadas} redes activas`,
          cls: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC]',
        };
      case 2:
        return {
          texto: '2 redes activas',
          cls: 'bg-[#F0FDFA] text-[#0F766E] border-[#5EEAD4]',
        };
      case 1:
        return {
          texto: '1 red activa',
          cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]',
        };
      default:
        return {
          texto: 'Sin redes activas',
          cls: 'bg-[#FAF5EF] text-[#5C4331] border-[#C4B5A0]',
        };
    }
  }, [redesActivasCalculadas]);

  const handleSeleccionarOpcion = (preguntaId: string, valor: number) => {
    setRespuestasMap((prev) => {
      const nuevo = { ...prev, [preguntaId]: valor };
      if (preguntaId === 'P1' && valor !== 1) {
        delete nuevo['P5'];
        delete nuevo['P6'];
        delete nuevo['P7'];
      }
      if (preguntaId === 'P2' && valor !== 1) {
        delete nuevo['P8'];
        delete nuevo['P9'];
        delete nuevo['P10'];
      }
      if (preguntaId === 'P3' && valor !== 1) {
        delete nuevo['P11'];
        delete nuevo['P12'];
        delete nuevo['P13'];
      }
      if (preguntaId === 'P4' && valor !== 1) {
        delete nuevo['P14'];
        delete nuevo['P15'];
        delete nuevo['P16'];
      }
      return nuevo;
    });
    setNotasMap((prev) => {
      const nuevo = { ...prev };
      if (preguntaId === 'P1' && valor !== 1) {
        delete nuevo['P5'];
        delete nuevo['P6'];
        delete nuevo['P7'];
      }
      if (preguntaId === 'P2' && valor !== 1) {
        delete nuevo['P8'];
        delete nuevo['P9'];
        delete nuevo['P10'];
      }
      if (preguntaId === 'P3' && valor !== 1) {
        delete nuevo['P11'];
        delete nuevo['P12'];
        delete nuevo['P13'];
      }
      if (preguntaId === 'P4' && valor !== 1) {
        delete nuevo['P14'];
        delete nuevo['P15'];
        delete nuevo['P16'];
      }
      return nuevo;
    });
    setIdTestGuardado(undefined);
  };

  const handleCambiarNota = (preguntaId: string, nota: string) => {
    setNotasMap((prev) => ({ ...prev, [preguntaId]: nota }));
    setIdTestGuardado(undefined);
  };

  const handleAutoLlenar = () => {
    setRespuestasMap({
      P1: 1, // Casado/a
      P2: 1, // Sí hijos
      P3: 1, // Sí parientes
      P4: 1, // Sí amigos
      P5: 3, // Cónyuge: 1 vez/sem o más
      P6: 1, // Cónyuge: a Apoyo emocional
      P7: 3, // Cónyuge: Mucho
      P8: 3, // Hijos: 1 vez/sem o más
      P9: 2, // Hijos: b Apoyo instrumental
      P10: 3, // Hijos: Mucho
      P11: 2, // Familiares: 1 o 2 veces/mes
      P12: 1, // Familiares: a Apoyo emocional
      P13: 2, // Familiares: Algo
      P14: 2, // Amigos: 1 o 2 veces/mes
      P15: 1, // Amigos: a Apoyo emocional
      P16: 3, // Amigos: Mucho
    });
    setNotasMap({
      P6: 'Acompañamiento cotidiano en el hogar.',
      P9: 'Apoyo en traslados a consulta médica y compras.',
    });
    setObservaciones('Persona mayor con red familiar y vecinal estable al momento de la entrevista.');
    setIdTestGuardado(undefined);
    toast.success('Inventario Díaz-Veiga autocompletado con simulación clínica.');
  };

  const handleGuardar = async () => {
    if (!todasRespondidas) {
      toast.warning('Responda todos los reactivos visibles antes de guardar.');
      return;
    }

    const respuestasPayload: RespuestaItem[] = CATALOGO_PREGUNTAS_DIAZ_VEIGA.map((p) => {
      const visible = !p.condicionVisible || p.condicionVisible(respuestasMap);
      return {
        seccion: p.id,
        valor: visible ? (respuestasMap[p.id] ?? 0) : 0,
        nota: visible ? (notasMap[p.id] || null) : null,
      };
    });

    const payload = {
      idPaciente: pacienteFinal,
      fechaCreacion: fechaEvaluacion || fechaHoy,
      edad,
      observaciones: observaciones.trim() || undefined,
      respuestas: respuestasPayload,
    };

    setEnviando(true);
    const toastId = toast.loading('Registrando inventario Díaz-Veiga en el sistema...');

    try {
      const respOperacion = await encolarEvaluacion(payload, token);
      if (respOperacion && respOperacion.analisis) {
        setModalResumen(respOperacion.analisis);
      }

      const opId = respOperacion.operation_id;
      let intentos = 0;
      const maxIntentos = 15;
      const intervalo = setInterval(async () => {
        intentos++;
        try {
          const track = await rastrearOperacion(opId, token);
          if (track.status === 'done') {
            clearInterval(intervalo);
            setIdTestGuardado(track.idTest);
            setFolioGuardado(track.folio);
            setNumeroEvaluacionGuardado(track.numeroEvaluacion);
            setEnviando(false);
            setModalAbierto(true);
            toast.success(`Inventario guardado con éxito [Folio: ${track.folio}]`, { id: toastId });
          } else if (track.status === 'failed') {
            clearInterval(intervalo);
            setEnviando(false);
            toast.error(`Fallo al procesar evaluación: ${track.error || 'Error interno'}`, { id: toastId });
          } else if (intentos >= maxIntentos) {
            clearInterval(intervalo);
            setEnviando(false);
            setModalAbierto(true);
            toast.info('La evaluación fue encolada y continúa procesándose.', { id: toastId });
          }
        } catch {
          if (intentos >= maxIntentos) {
            clearInterval(intervalo);
            setEnviando(false);
            setModalAbierto(true);
          }
        }
      }, 800);
    } catch (err: any) {
      setEnviando(false);
      toast.error(err.message || 'Error al conectar con el servidor', { id: toastId });
    }
  };

  const nombresPreguntasDict: Record<string, string> = useMemo(() => {
    const dict: Record<string, string> = {};
    CATALOGO_PREGUNTAS_DIAZ_VEIGA.forEach((p) => {
      const etiqueta = p.bloque === 'Identificación' ? p.titulo : `${p.bloque}: ${p.titulo}`;
      dict[p.id] = etiqueta;
      dict[p.codigo] = etiqueta;
    });
    return dict;
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] flex flex-col font-sans antialiased">
      <Toaster richColors position="top-right" />

      {vista === 'historial' ? (
        <HistorialView
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          token={token}
          nombrePaciente={nombrePaciente}
          edadPaciente={edadPaciente}
          origen={origenHistorial}
          nombresPreguntas={nombresPreguntasDict}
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
            cargando={enviando}
            onVerHistorial={() => handleVerHistorial('test')}
            onAutoLlenar={handleAutoLlenar}
          />

          <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 pb-32">
            {idTestGuardado && (
              <section className="mb-6 p-4 bg-[#F0FDF4] border-2 border-[#86EFAC] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#166534] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
                    <p className="text-xs text-[#166534]">
                      Test #{numeroEvaluacionGuardado ?? idTestGuardado}
                      {folioGuardado && ` · Folio oficial: ${folioGuardado}`}
                    </p>
                  </div>
                </div>
                {modalResumen && (
                  <button
                    type="button"
                    onClick={() => setModalAbierto(true)}
                    className="tap-target px-3 py-1.5 bg-white border border-[#86EFAC] hover:bg-[#F0FDF4] text-[#166534] rounded-lg text-xs font-bold transition-all shadow-2xs"
                  >
                    Ver Resumen
                  </button>
                )}
              </section>
            )}

            <DatosPacienteCard
              idPaciente={pacienteFinal}
              nombre={nombrePaciente}
              edad={edadPaciente}
              sexo={sexoPaciente}
              fecha={fechaEvaluacion}
              onCambiarNombre={setNombrePaciente}
              onCambiarEdad={(nuevaEdad) => {
                setEdadPaciente(nuevaEdad);
                setEdad(nuevaEdad);
              }}
              onCambiarSexo={setSexoPaciente}
              onCambiarFecha={setFechaEvaluacion}
              deshabilitado={Boolean(idTestGuardado)}
            />

            <section className="mb-6 bg-[#EDE6DC] border border-[#C4B5A0] rounded-xl p-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-[#6D411F] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-[#3C2415] leading-relaxed">
                <span className="font-bold block text-[#2B1D14] mb-0.5">
                  Instrucciones de aplicación (Anexo 24):
                </span>
                Realice las preguntas en función de la frecuencia con la que la persona mayor ve y habla con cónyuge, hijos, familiares próximos y amigos, el tipo de apoyo recibido y su grado de satisfacción. Registre la respuesta tal cual corresponda a la situación actual.
              </div>
            </section>

            <section aria-labelledby="seccion-redes-principales" className="mb-8">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b-2 border-[#B38E5D]">
                <Users className="w-5 h-5 text-[#6D411F]" aria-hidden="true" />
                <h2 id="seccion-redes-principales" className="text-base sm:text-lg font-extrabold text-[#2B1D14]">
                  Evaluación de Redes Sociales y Vínculos Próximos
                </h2>
              </div>

              <div className="space-y-6">
                {REDES_EVALUACION.map((red) => {
                  const preguntaPuente = catalogoPorId[red.claveIdentificacion];
                  if (!preguntaPuente) return null;

                  const activa = red.esActiva(respuestasMap);
                  const preguntasRelacion = activa ? (preguntasPorBloque[red.bloque] || []) : [];

                  return (
                    <div key={red.claveIdentificacion} className="space-y-4">
                      {/* Pregunta puente de identificación */}
                      <CriterioCard
                        pregunta={preguntaPuente}
                        numeroVisual={red.numeroPuente}
                        valorSeleccionado={respuestasMap[preguntaPuente.id]}
                        onSeleccionar={(val) => handleSeleccionarOpcion(preguntaPuente.id, val)}
                      />

                      {/* Sub-bloque contiguo e inmediato si la pregunta puente fue respondida afirmativamente */}
                      {activa && preguntasRelacion.length > 0 && (
                        <div className="ml-2 sm:ml-6 pl-3 sm:pl-5 border-l-4 border-[#B38E5D] space-y-4 py-2 transition-all">
                          <div className="bg-[#3C2415] text-white px-4 py-2.5 rounded-lg flex items-center justify-between gap-2 shadow-xs">
                            <div className="flex items-center gap-2">
                              <HeartHandshake className="w-4 h-4 text-[#DDC7A0] shrink-0" aria-hidden="true" />
                              <h3 className="text-xs sm:text-sm font-extrabold tracking-wide">
                                {red.tituloSubBloque}
                              </h3>
                            </div>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#5A3A25] text-[#E5D5C0] border border-[#C8AD8D] shrink-0">
                              Red activa
                            </span>
                          </div>

                          <div className="space-y-4">
                            {preguntasRelacion.map((preguntaHija, idx) => (
                              <CriterioCard
                                key={preguntaHija.id}
                                pregunta={preguntaHija}
                                numeroVisual={`${red.subReactivosPrefijo}.${idx + 1}`}
                                valorSeleccionado={respuestasMap[preguntaHija.id]}
                                onSeleccionar={(val) => handleSeleccionarOpcion(preguntaHija.id, val)}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mt-6 bg-white p-4 sm:p-5 rounded-xl border-2 border-[#C4B5A0] shadow-xs">
              <label htmlFor="observaciones-diaz-veiga" className="block text-xs font-extrabold uppercase tracking-wider text-[#6D411F] mb-1.5">
                Observaciones Clínicas Generales (Opcional, máx. 255 caracteres)
              </label>
              <textarea
                id="observaciones-diaz-veiga"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value.slice(0, 255))}
                placeholder="Anotaciones descriptivas sobre contexto familiar o redes próximas observadas..."
                rows={3}
                maxLength={255}
                className="w-full px-3 py-2 text-sm border-2 border-[#C4B5A0] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#5C4331]/70 focus:border-[#691C32] transition-all resize-none"
              />
              <div className="text-right mt-1 text-[11px] font-semibold text-[#5C4331] tabular-nums">
                {observaciones.length}/255 caracteres
              </div>
            </section>
          </main>

          <BottomActionBar
            itemsRespondidos={itemsRespondidos}
            totalCriterios={totalPreguntas}
            redesActivas={redesActivasCalculadas}
            todasRespondidas={todasRespondidas}
            enviando={enviando}
            idTestGuardado={idTestGuardado}
            badgeClasificacion={badgeClasificacion}
            onReiniciar={handleNuevaEvaluacion}
            onGuardar={handleGuardar}
            textoBotonGuardar="Guardar Evaluación"
          />

          {modalAbierto && modalResumen && (
            <ResumenModal
              analisis={modalResumen}
              idTest={idTestGuardado}
              folio={folioGuardado}
              numeroEvaluacion={numeroEvaluacionGuardado}
              idPaciente={pacienteFinal}
              idGeriatra={geriatraFinal}
              nombresPreguntas={nombresPreguntasDict}
              onCerrar={() => setModalAbierto(false)}
              onVerHistorial={() => {
                setModalAbierto(false);
                handleVerHistorial('modal');
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

export default App;

