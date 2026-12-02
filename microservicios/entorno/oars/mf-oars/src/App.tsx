import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { CheckCircle2, Eye } from 'lucide-react';
import {
  HistorialItem,
  PacienteDemografico,
  PreviewResponse,
  RespuestaItem,
} from './types/oars.types';
import { CATALOGO_PREGUNTAS_OARS } from './data/catalogoPreguntasOars';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { BottomActionBar } from './components/BottomActionBar';
import { CriterioCard } from './components/CriterioCard';
import { DatosPacienteCard } from './components/DatosPacienteCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { encolarEvaluacion, rastrearOperacion, obtenerHistorial, obtenerDetalle } from './services/oarsService';
import { PacienteService } from './services/pacienteService';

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

  // Limpieza inmediata del token de la URL (query/hash) para evitar fugas en historial y Referer (SEC-OARS-07)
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

  // Fecha de evaluación
  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Datos demográficos de la persona mayor (precargados y editables)
  const [nombrePaciente, setNombrePaciente] = useState<string>('Juan Pérez González');
  const [edadPaciente, setEdadPaciente] = useState<number>(76);
  const [sexoPaciente, setSexoPaciente] = useState<string>('Masculino');
  const [fechaEvaluacion, setFechaEvaluacion] = useState<string>(fechaHoy);

  // Estado del formulario clínico
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [notasMap, setNotasMap] = useState<Record<string, string>>({});
  const [observaciones, setObservaciones] = useState<string>('');
  const [edad, setEdad] = useState<number>(76);

  // Datos demográficos precargados
  const [pacienteInfo, setPacienteInfo] = useState<PacienteDemografico | null>(null);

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

  // Precargar expediente demográfico
  useEffect(() => {
    let cancelado = false;
    if (pacienteFinal) {
      PacienteService.obtenerPaciente(pacienteFinal, token)
        .then((datos) => {
          if (!cancelado && datos) {
            setPacienteInfo(datos as any);
            if (datos.nombreCompleto) {
              setNombrePaciente(datos.nombreCompleto);
            }
            if (datos.edad) {
              setEdadPaciente(datos.edad);
              setEdad(datos.edad);
            }
            if (datos.sexo) {
              setSexoPaciente(datos.sexo);
            }
            toast.info(`Expediente precargado: ${datos.nombreCompleto}`, {
              description: `Edad: ${datos.edad} años.`,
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

  // Preguntas visibles (P2 solo es requerida si P1 == 1 Casado/Unión Libre)
  const preguntasVisibles = useMemo(() => {
    return CATALOGO_PREGUNTAS_OARS.filter((p) => {
      if (p.condicionVisible) {
        return p.condicionVisible(respuestasMap);
      }
      return true;
    });
  }, [respuestasMap]);

  const totalPreguntas = preguntasVisibles.length;

  const itemsRespondidos = useMemo(() => {
    let count = 0;
    preguntasVisibles.forEach((p) => {
      if (respuestasMap[p.id] !== undefined) count++;
    });
    return count;
  }, [preguntasVisibles, respuestasMap]);

  const todasRespondidas = itemsRespondidos === totalPreguntas && totalPreguntas > 0;

  // Cálculo en tiempo real del grado clínico OARS (1 a 6)
  const gradoOarsCalculado = useMemo(() => {
    const p13 = respuestasMap['P13'] ?? 2;
    const p6 = respuestasMap['P6'] ?? 1;
    const p7 = respuestasMap['P7'] ?? 1;
    const p9 = respuestasMap['P9'] ?? 1;
    const p4 = respuestasMap['P4'] ?? 1;
    const p5 = respuestasMap['P5'] ?? 3;
    const p12 = respuestasMap['P12'] ?? 2;

    if (p13 === 3 && p6 >= 2 && p7 >= 2 && p9 === 1 && p12 >= 2) {
      if (p6 >= 3 && p7 >= 3 && p4 >= 3 && p12 === 3) {
        return 1;
      }
      return 2;
    }

    if (p13 >= 2) {
      if (p6 >= 1 && p7 >= 1 && p9 === 1 && p12 >= 1) {
        return 2;
      }
      return 3;
    }

    if (p13 === 0) {
      if (p6 === 0 && p7 === 0 && p9 === 0 && p4 === 0 && p12 === 0) {
        return 6;
      }
      if (p6 === 0 || p7 === 0 || p9 === 0) {
        return (p12 === 0) ? 6 : 5;
      }
      return 5;
    }

    if (p6 === 0 && p9 === 0) {
      return (p12 === 0) ? 6 : 5;
    }
    if (p6 === 0 || p9 === 0 || (p4 <= 1 && p7 <= 1 && p12 <= 1)) {
      return 5;
    }

    if (p12 <= 1 || (p6 <= 1 && p5 <= 2 && p12 <= 2)) {
      return 4;
    }

    return 3;
  }, [respuestasMap]);

  const badgeClasificacion = useMemo(() => {
    switch (gradoOarsCalculado) {
      case 1:
        return {
          texto: 'Excelentes Recursos',
          cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        };
      case 2:
        return {
          texto: 'Buenos Recursos',
          cls: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
        };
      case 3:
        return {
          texto: 'Ligeramente Deteriorados',
          cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        };
      case 4:
        return {
          texto: 'Moderadamente Deteriorados',
          cls: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
        };
      case 5:
        return {
          texto: 'Bastante Deteriorados',
          cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        };
      case 6:
      default:
        return {
          texto: 'Totalmente Deteriorados',
          cls: 'bg-[#FFF1F2] text-[#881337] border-[#FECDD3]',
        };
    }
  }, [gradoOarsCalculado]);

  const handleSeleccionarOpcion = (preguntaId: string, valor: number) => {
    setRespuestasMap((prev) => {
      const nuevo = { ...prev, [preguntaId]: valor };
      // Si cambia estado civil a distinto de casado/unión libre, quitar P2
      if (preguntaId === 'P1' && valor !== 1) {
        delete nuevo['P2'];
      }
      return nuevo;
    });
    // Al modificar cualquier respuesta, permitir re-guardar
    setIdTestGuardado(undefined);
  };

  const handleCambiarNota = (preguntaId: string, nota: string) => {
    setNotasMap((prev) => ({ ...prev, [preguntaId]: nota }));
    setIdTestGuardado(undefined);
  };

  const handleAutoLlenar = () => {
    const respuestasSimuladas: Record<string, number> = {
      P1: 1, // Casado o Unión Libre
      P2: 1, // Sí vive su esposo(a)
      P3: 1, // Esposo(a)
      P4: 2, // 2 personas
      P5: 6, // 1 - 3 veces por semana
      P6: 2, // De 3 a 4 personas
      P7: 3, // Más de 6 veces a la semana
      P8: 2, // 2 - 6 veces
      P9: 1, // Sí tiene en quién confiar
      P10: 0, // Casi nunca se siente en soledad
      P11: 1, // Tan a menudo como quisiera
      P12: 3, // Sí: De forma indefinida
      P13: 3, // Muy satisfactoria
    };

    const notasSimuladas: Record<string, string> = {
      P3: 'Vive con cónyuge y un hijo adulto.',
      P9: 'Su cónyuge e hija menor son su red de confianza primordial.',
      P12: 'Su hija mayor asumiría el cuidado formal indefinido si fuese requerido.',
    };

    setRespuestasMap(respuestasSimuladas);
    setNotasMap(notasSimuladas);
    setObservaciones('Paciente comunicativo, con red de apoyo familiar sólida y accesible.');
    setIdTestGuardado(undefined);
    toast.success('Escala OARS autocompletada con simulación clínica estándar.');
  };

  const handleGuardar = async () => {
    if (!todasRespondidas) {
      toast.warning('Por favor responda todas las preguntas antes de guardar.');
      return;
    }

    const respuestasPayload: RespuestaItem[] = Object.entries(respuestasMap).map(
      ([seccion, valor]) => ({
        seccion,
        valor,
        nota: notasMap[seccion] || null,
      })
    );

    // Si P2 no aplica (P1 != 1), agregar P2 con valor 2 (no aplica)
    if (respuestasMap['P1'] !== 1 && respuestasMap['P2'] === undefined) {
      respuestasPayload.push({
        seccion: 'P2',
        valor: 2,
        nota: 'No aplica (soltero/viudo/divorciado)',
      });
    }

    const payload = {
      idPaciente: pacienteFinal,
      fechaCreacion: fechaHoy,
      edad,
      observaciones: observaciones.trim() || undefined,
      respuestas: respuestasPayload,
    };

    setEnviando(true);
    const toastId = toast.loading('Registrando evaluación OARS en el sistema...');

    try {
      const respOperacion = await encolarEvaluacion(payload, token);

      if (respOperacion && respOperacion.analisis) {
        setModalResumen(respOperacion.analisis);
      }

      const opId = respOperacion.operation_id;

      // Sondeo asíncrono para confirmación de persistencia y obtención de Folio / Test #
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
            toast.success(`Evaluación OARS guardada con éxito [Folio: ${track.folio}]`, {
              id: toastId,
            });
          } else if (track.status === 'failed') {
            clearInterval(intervalo);
            setEnviando(false);
            toast.error(`Fallo al procesar evaluación: ${track.error || 'Error interno'}`, {
              id: toastId,
            });
          } else if (intentos >= maxIntentos) {
            clearInterval(intervalo);
            setEnviando(false);
            setModalAbierto(true);
            toast.info('La evaluación fue encolada y está procesándose en segundo plano.', {
              id: toastId,
            });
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
      console.error('Error al guardar evaluación OARS:', err);
      toast.error(err.message || 'Error al conectar con el servidor', {
        id: toastId,
      });
    }
  };

  const nombresPreguntasDict: Record<string, string> = useMemo(() => {
    const dict: Record<string, string> = {};
    CATALOGO_PREGUNTAS_OARS.forEach((p) => {
      dict[p.id] = p.titulo;
      dict[p.codigo] = p.titulo;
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
          {/* Top Bar Institucional + Sub-cabecera del Test (Reglas 1, 2, 3) */}
          <HeaderEvaluacion
            idPaciente={pacienteFinal}
            idGeriatra={geriatraFinal}
            fecha={fechaEvaluacion}
            nombrePaciente={nombrePaciente}
            edadPaciente={edadPaciente}
            nombreInstrumento="Older American and Resource Socials (OARS)"
            anexoTexto="Instrumentos de evaluación · Entorno · Escala de Recursos Sociales (INGER · Anexo 23)"
            cargando={enviando}
            onVerHistorial={() => handleVerHistorial('test')}
            onAutoLlenar={handleAutoLlenar}
          />

          <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 pb-32">
            {/* Banner de Éxito cuando ya se guardó (Estilo idéntico a Braden) */}
            {idTestGuardado && (
              <section className="mb-6 p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center justify-between gap-3 text-[#166534] shadow-sm animate-fadeIn">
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

            {/* Datos de la Persona Mayor (Autollenados desde mock y editables) */}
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

            {/* Listado de Reactivos / Criterios de la Escala OARS */}
            <div className="space-y-4">
              {preguntasVisibles.map((pregunta) => (
                <CriterioCard
                  key={pregunta.id}
                  pregunta={pregunta}
                  valorSeleccionado={respuestasMap[pregunta.id]}
                  nota={notasMap[pregunta.id]}
                  onSeleccionar={(val) => handleSeleccionarOpcion(pregunta.id, val)}
                  onCambiarNota={(nota) => handleCambiarNota(pregunta.id, nota)}
                  permitirNota={true}
                />
              ))}
            </div>

            {/* Observaciones generales de la consulta */}
            <section className="mt-6 bg-white p-4 sm:p-5 rounded-xl border-2 border-[#DDD0BF] shadow-xs">
              <label htmlFor="observaciones-oars" className="block text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-1.5">
                Observaciones Clínicas Generales (Opcional - máx. 255 caracteres)
              </label>
              <textarea
                id="observaciones-oars"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value.slice(0, 255))}
                placeholder="Anotaciones cualitativas sobre la red social, dinámicas familiares o factores de riesgo detectados..."
                rows={3}
                maxLength={255}
                className="w-full px-3 py-2 text-sm border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#8C7A6B] focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all resize-none"
              />
              <div className="text-right mt-1 text-[11px] font-semibold text-[#8C7A6B]">
                {observaciones.length}/255 caracteres
              </div>
            </section>
          </main>

          {/* Barra de Acción Fija Inferior (Reglas 5, 8) */}
          <BottomActionBar
            itemsRespondidos={itemsRespondidos}
            totalCriterios={totalPreguntas}
            puntuacionTotal={gradoOarsCalculado}
            maxPuntos={6}
            unidadPuntaje="grado"
            nombreItem="preguntas"
            todasRespondidas={todasRespondidas}
            enviando={enviando}
            idTestGuardado={idTestGuardado}
            badgeClasificacion={badgeClasificacion}
            onReiniciar={handleNuevaEvaluacion}
            onGuardar={handleGuardar}
            textoBotonGuardar="Guardar Evaluación"
          />

          {/* Modal de Resultados Normalizado (Reglas 6, 7, 8, 9, 15) */}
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

