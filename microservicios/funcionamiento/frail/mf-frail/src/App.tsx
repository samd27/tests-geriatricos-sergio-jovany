import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import {
  HistorialItem,
  PacienteMockData,
  PreviewResponse,
  RespuestaItem,
} from './types/frail.types';
import { CATALOGO_CRITERIOS_FRAIL, ENFERMEDADES_OFICIALES_FRAIL } from './data/catalogoCriterios';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { BottomActionBar } from './components/BottomActionBar';
import { CriterioCard } from './components/CriterioCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { EnfermedadesSelector } from './components/EnfermedadesSelector';
import { CalculadoraPeso } from './components/CalculadoraPeso';
import { encolarEvaluacion, rastrearOperacion, obtenerHistorial, obtenerDetalle } from './services/frailService';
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
    let urlToken = '';
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('token')) {
      urlToken = searchParams.get('token')!;
    } else {
      const hash = window.location.hash;
      if (hash.includes('codigo=')) {
        const match = hash.match(/codigo=([^&]+)/);
        if (match) urlToken = match[1];
      }
    }

    if (urlToken && typeof window !== 'undefined' && window.history?.replaceState) {
      // Sanitizacion inmediata de URL para evitar fuga de tokens en historial y cabecera Referer (CWE-598)
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('token');
        if (cleanUrl.hash.includes('codigo=')) {
          cleanUrl.hash = '';
        }
        window.history.replaceState({}, document.title, cleanUrl.toString());
      } catch (ignored) {}
    }

    return urlToken;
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

  // Estado del formulario clínico
  const [respuestasMap, setRespuestasMap] = useState<Record<string, number>>({});
  const [notasMap, setNotasMap] = useState<Record<string, string>>({});
  const [enfermedadesSeleccionadas, setEnfermedadesSeleccionadas] = useState<string[]>([]);
  const [observaciones, setObservaciones] = useState<string>('');
  const [edad, setEdad] = useState<number>(75);

  // Datos demográficos precargados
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
    setEnfermedadesSeleccionadas([]);
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setOrigenHistorial('test');
    setVista('form');
  };

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Precargar expediente demográfico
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
              description: `Edad: ${datos.edad} años.`,
              duration: 3500,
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

  // Total de reactivos respondidos (0 a 5)
  const totalCriterios = CATALOGO_CRITERIOS_FRAIL.length;
  const itemsRespondidos = useMemo(() => {
    let count = 0;
    CATALOGO_CRITERIOS_FRAIL.forEach((c) => {
      if (respuestasMap[c.id] !== undefined) count++;
    });
    return count;
  }, [respuestasMap]);

  const todasRespondidas = itemsRespondidos === totalCriterios;

  // Cálculo en tiempo real de los puntos de fragilidad (0 a 5)
  const puntuacionTotal = useMemo(() => {
    let total = 0;

    // 1. Fatiga: 1 o 2 = 1 pt; 3,4,5 = 0 pts
    if (respuestasMap['FATIGA'] !== undefined) {
      const v = respuestasMap['FATIGA'];
      if (v === 1 || v === 2) total += 1;
    }

    // 2. Resistencia: 1 = 1 pt; 0 = 0 pts
    if (respuestasMap['RESISTENCIA'] === 1) {
      total += 1;
    }

    // 3. Aeróbica: 1 = 1 pt; 0 = 0 pts
    if (respuestasMap['AEROBICA'] === 1) {
      total += 1;
    }

    // 4. Enfermedades: 1 = 1 pt (5 o más); 0 = 0 pts (0-4)
    if (respuestasMap['ENFERMEDADES'] === 1 || (respuestasMap['ENFERMEDADES'] && respuestasMap['ENFERMEDADES'] >= 5)) {
      total += 1;
    }

    // 5. Pérdida de peso: 1 = 1 pt; 0 = 0 pts
    if (respuestasMap['PERDIDA_PESO'] === 1) {
      total += 1;
    }

    return total;
  }, [respuestasMap]);

  // Clasificación diagnóstica oficial de la Escala FRAIL (INGER Anexo 10)
  const badgeClasificacion = useMemo(() => {
    if (itemsRespondidos === 0) {
      return { cls: 'bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]', texto: 'Sin responder' };
    }
    if (puntuacionTotal >= 3) {
      return {
        cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
        texto: 'Probable Fragilidad (3-5 pts)',
      };
    }
    if (puntuacionTotal >= 1) {
      return {
        cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
        texto: 'Probable Pre-fragilidad (1-2 pts)',
      };
    }
    return {
      cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
      texto: 'Sin Fragilidad / Robustez (0 pts)',
    };
  }, [itemsRespondidos, puntuacionTotal]);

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

  // Sincronización del selector de 11 enfermedades con la opción y nota del reactivo 4
  const handleEnfermedadesChange = (nuevas: string[]) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setEnfermedadesSeleccionadas(nuevas);
    const count = nuevas.length;
    const esMultimorb = count >= 5;
    const nuevoValor = esMultimorb ? 1 : 0;

    setRespuestasMap((prev) => ({
      ...prev,
      ENFERMEDADES: nuevoValor,
    }));

    const notaTexto = `Comorbilidades confirmadas (${count}/11): ${
      nuevas.length > 0 ? nuevas.join(', ') : 'Ninguna'
    }`;
    setNotasMap((prev) => ({
      ...prev,
      ENFERMEDADES: notaTexto,
    }));
  };

  // Sincronización de la calculadora de peso con la opción y nota del reactivo 5
  const handleCalculoPeso = (
    pct: number | null,
    pActual: number | null,
    pPrevio: number | null
  ) => {
    if (pct === null) return;
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    const esPerdida = pct >= 5.0;
    const nuevoValor = esPerdida ? 1 : 0;

    setRespuestasMap((prev) => ({
      ...prev,
      PERDIDA_PESO: nuevoValor,
    }));

    const notaTexto = `Peso actual: ${pActual} kg, Peso previo: ${pPrevio} kg (Variación: ${pct.toFixed(
      1
    )}%)`;
    setNotasMap((prev) => ({
      ...prev,
      PERDIDA_PESO: notaTexto,
    }));
  };

  // Autocompletar simulación clínica (Caso de Probable Fragilidad: 3 pts)
  const handleAutoLlenar = () => {
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    const enfSimuladas = [
      'Hipertensión arterial sistémica',
      'Diabetes',
      'Cardiopatía isquémica',
      'Artritis (incluye osteoartrosis y artritis reumatoide)',
      'Enfermedad renal crónica',
    ];

    setEnfermedadesSeleccionadas(enfSimuladas);

    setRespuestasMap({
      FATIGA: 2,         // La mayor parte del tiempo -> 1 pt
      RESISTENCIA: 1,    // Dificultad para subir escalones -> 1 pt
      AEROBICA: 0,       // Sin dificultad para caminar 100m -> 0 pts
      ENFERMEDADES: 1,   // 5 enfermedades -> 1 pt
      PERDIDA_PESO: 0,   // Peso estable -> 0 pts
    });

    setNotasMap({
      FATIGA: 'Agotamiento frecuente por las tardes sin esfuerzo físico intenso',
      RESISTENCIA: 'Refiere disnea y debilidad de miembros inferiores al subir escaleras',
      ENFERMEDADES: `Comorbilidades confirmadas (5/11): ${enfSimuladas.join(', ')}`,
      PERDIDA_PESO: 'Peso actual: 64 kg, Peso previo: 65 kg (Variación: 1.5% - Sin pérdida significativa)',
    });

    setObservaciones(
      'Paciente geriátrico evaluado en consulta externa. Presenta criterios de probable fragilidad (3/5 pts: Fatiga, Resistencia y Multimorbilidad). Se sugiere inicio de ejercicio multicomponente Vivifrail e interconsulta nutricional.'
    );

    toast.success('Formulario completado con caso clínico simulado (Probable Fragilidad: 3 pts)');
  };

  // Restablecer formulario
  const handleReiniciar = () => {
    if (
      !idTestGuardado &&
      itemsRespondidos > 0 &&
      !window.confirm('¿Desea restablecer todas las respuestas de la Escala FRAIL?')
    ) {
      return;
    }
    setRespuestasMap({});
    setNotasMap({});
    setEnfermedadesSeleccionadas([]);
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    toast.info('Formulario restablecido');
  };

  // Envío y persistencia asíncrona de la evaluación
  const handleGuardarEvaluacion = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    if (!todasRespondidas) {
      toast.error('Complete los 5 criterios de la escala FRAIL antes de guardar');
      return;
    }

    setEnviando(true);

    const respuestasList: RespuestaItem[] = CATALOGO_CRITERIOS_FRAIL.map((c) => ({
      seccion: c.id,
      valor: respuestasMap[c.id],
      nota: notasMap[c.id],
    }));

    const payload = {
      idPaciente: pacienteFinal,
      fechaCreacion: fechaHoy,
      edad: edad,
      observaciones: observaciones.trim() || undefined,
      respuestas: respuestasList,
    };

    try {
      const response = await encolarEvaluacion(payload, token);
      setIdOperacionGuardada(response.idOperacion);
      setModalResumen(response.analisis);
      setModalAbierto(true);

      toast.success('Evaluación procesada correctamente', {
        description: `Diagnóstico: ${response.analisis.resultado.nivelRiesgo.replace('_', ' ')} (${response.analisis.resultado.puntuacionTotal}/5 pts).`,
      });

      // Polling de confirmación de persistencia asíncrona (Track)
      let intentos = 0;
      const interval = setInterval(async () => {
        intentos++;
        try {
          const track = await rastrearOperacion(response.idOperacion, token);
          if (track.estado === 'done') {
            clearInterval(interval);
            if (track.idTest) setIdTestGuardado(track.idTest);
            if (track.folio) setFolioGuardado(track.folio);
            if (track.numeroEvaluacion) setNumeroEvaluacionGuardado(track.numeroEvaluacion);
            setEnviando(false);
          } else if (track.estado === 'failed' || intentos > 15) {
            clearInterval(interval);
            setEnviando(false);
          }
        } catch {
          if (intentos > 15) {
            clearInterval(interval);
            setEnviando(false);
          }
        }
      }, 1200);
    } catch (err: any) {
      setEnviando(false);
      toast.error('Error al guardar la evaluación', {
        description: err.message || 'Fallo de comunicación con el microservicio FRAIL',
      });
    }
  };

  // Renderizado condicional de la vista de historial longitudinal
  if (vista === 'historial') {
    return (
      <>
        <Toaster position="top-right" richColors />
        <HistorialView
          idPaciente={pacienteFinal}
          idGeriatra={geriatraFinal}
          token={token}
          nombrePaciente={
            pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
          }
          edadPaciente={edad}
          origen={origenHistorial}
          obtenerHistorial={obtenerHistorial}
          obtenerDetalle={obtenerDetalle}
          onNuevaEvaluacion={handleNuevaEvaluacion}
          onVolver={handleVolverAEvaluacion}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] pb-28">
      <Toaster position="top-right" richColors />

      {/* Top Bar institucional fija y sub-cabecera del test (Reglas 1, 2, 3) */}
      <HeaderEvaluacion
        idPaciente={pacienteFinal}
        idGeriatra={geriatraFinal}
        fecha={fechaHoy}
        nombrePaciente={
          pacienteInfo ? `${pacienteInfo.nombres} ${pacienteInfo.apellidoPaterno}` : undefined
        }
        edadPaciente={edad}
        nombreInstrumento="Escala FRAIL (Detección de Fragilidad en la Persona Mayor)"
        anexoTexto="Valoración Geriátrica Integral · Escala FRAIL (INGER · Anexo 10)"
        cargando={cargandoPaciente || enviando}
        onVerHistorial={() => handleVerHistorial('test')}
        onAutoLlenar={handleAutoLlenar}
      />

      {/* Contenedor central de los 5 reactivos */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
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
        {CATALOGO_CRITERIOS_FRAIL.map((criterio) => {
          return (
            <CriterioCard
              key={criterio.id}
              criterio={criterio}
              valorSeleccionado={respuestasMap[criterio.id]}
              nota={notasMap[criterio.id]}
              unidadPuntos="pt"
              onSeleccionar={(val) => handleSelectOpcion(criterio.id, val)}
              onCambiarNota={(nota) => handleNotaChange(criterio.id, nota)}
              permitirNota={true}
            >
              {/* Criterio 4: Selector enriquecido interactivo de 11 comorbilidades */}
              {criterio.id === 'ENFERMEDADES' && (
                <EnfermedadesSelector
                  enfermedadesSeleccionadas={enfermedadesSeleccionadas}
                  onChange={handleEnfermedadesChange}
                />
              )}

              {/* Criterio 5: Calculadora oficial de variación ponderal */}
              {criterio.id === 'PERDIDA_PESO' && (
                <CalculadoraPeso
                  pesoActualInicial={pacienteInfo?.peso}
                  onCalculo={handleCalculoPeso}
                />
              )}
            </CriterioCard>
          );
        })}

        {/* Sección de Observaciones Clínicas Generales */}
        <section className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] shadow-xs">
          <label
            htmlFor="observaciones-clinicas"
            className="block text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#7B4D29] mb-1.5"
          >
            Observaciones Clínicas Globales de la Consulta:
          </label>
          <textarea
            id="observaciones-clinicas"
            rows={3}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Anotaciones gerontológicas, soporte familiar, adherencia a ejercicio o plan de intervención..."
            maxLength={255}
            className="w-full text-xs sm:text-sm p-3 bg-[#FAF7F2] border border-[#C4B5A0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8D5B36] focus:bg-white text-[#2B1D14] placeholder-[#A39281]"
          />
        </section>
      </main>

      {/* Barra de Acción Inferior Fija (Regla 5) */}
      <BottomActionBar
        itemsRespondidos={itemsRespondidos}
        totalCriterios={totalCriterios}
        puntuacionTotal={puntuacionTotal}
        maxPuntos={5}
        unidadPuntaje="pts"
        nombreItem="criterios"
        todasRespondidas={todasRespondidas}
        enviando={enviando}
        idTestGuardado={idTestGuardado}
        badgeClasificacion={badgeClasificacion}
        onReiniciar={handleReiniciar}
        onGuardar={handleGuardarEvaluacion}
        textoBotonGuardar="Guardar Evaluación"
        labelProgreso="Progreso de la evaluación Escala FRAIL"
      />

      {/* Modal de Resultados y Guardado Clínico (Reglas 6, 7, 8, 9, 15) */}
      {modalAbierto && modalResumen && (
        <ResumenModal
          analisis={modalResumen}
          idOperacion={idOperacionGuardada}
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
    </div>
  );
};

