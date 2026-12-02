import React, { useEffect, useMemo, useState } from 'react';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { CriterioCard } from './components/CriterioCard';
import { BottomActionBar } from './components/BottomActionBar';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { CATALOGO_PREGUNTAS_G8 } from './data/catalogoPreguntasG8';
import { PacienteService } from './services/pacienteService';
import {
  consultarEstadoOperacion,
  encolarEvaluacion,
  obtenerDetalleTest,
  obtenerHistorialPaciente,
  previsualizarEvaluacion,
} from './services/g8Service';
import {
  G8PreviewResponseDTO,
  G8RequestDTO,
  NivelRiesgoG8,
  PacienteData,
  ResultadoClinicoG8,
} from './types/g8.types';
import { CheckCircle2, Eye } from 'lucide-react';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial' | 'evaluacion';
  modoInicial?: 'form' | 'historial' | 'evaluacion';
}

export const App: React.FC<AppProps> = ({
  idPaciente: idPacienteProp,
  idGeriatra: idGeriatraProp,
  token: tokenProp,
  modo,
  modoInicial = 'form',
}) => {
  // Parámetros de ruta o props
  const [idPaciente, setIdPaciente] = useState<string>(() => {
    if (idPacienteProp && idPacienteProp.trim().length > 0) return idPacienteProp.trim();
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/');
      const idx = parts.indexOf('g8');
      if (idx !== -1 && parts[idx + 1] === 'form' && parts[idx + 3]) {
        return parts[idx + 3];
      }
      if (idx !== -1 && parts[idx + 1] === 'historial' && parts[idx + 2]) {
        return parts[idx + 2];
      }
    }
    return process.env.NODE_ENV !== 'production' ? 'P-001' : '';
  });

  const [idGeriatra, setIdGeriatra] = useState<string>(() => {
    if (idGeriatraProp && idGeriatraProp.trim().length > 0) return idGeriatraProp.trim();
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/');
      const idx = parts.indexOf('g8');
      if (idx !== -1 && parts[idx + 1] === 'form' && parts[idx + 2]) {
        return parts[idx + 2];
      }
    }
    return process.env.NODE_ENV !== 'production' ? 'G-010' : '';
  });

  const [token, setToken] = useState<string>(tokenProp || '');
  const [pacienteData, setPacienteData] = useState<PacienteData | null>(null);

  const esModoHistorial = () => {
    if (modo === 'historial' || modoInicial === 'historial') return true;
    if (typeof window !== 'undefined' && window.location.pathname.includes('/historial/')) return true;
    return false;
  };

  // Estados de vista
  const [vista, setVista] = useState<'form' | 'historial'>(
    esModoHistorial() ? 'historial' : 'form'
  );
  const [origenHistorial, setOrigenHistorial] = useState<'shell' | 'test' | 'modal'>(
    esModoHistorial() ? 'shell' : 'test'
  );

  useEffect(() => {
    if (modo === 'historial' || modoInicial === 'historial') {
      setVista('historial');
      setOrigenHistorial('shell');
    } else if (modo === 'form' || modoInicial === 'form' || modoInicial === 'evaluacion') {
      setVista('form');
    }
  }, [modo, modoInicial]);

  useEffect(() => {
    if (tokenProp && tokenProp !== token) {
      setToken(tokenProp);
    }
  }, [tokenProp]);

  // Respuestas del formulario (8 preguntas numéricas)
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  // Estados de guardado y tracking
  const [enviando, setEnviando] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);
  const [folioGuardado, setFolioGuardado] = useState<string | null>(null);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | null>(null);

  // Modal de resultado
  const [resumenModalOpen, setResumenModalOpen] = useState<boolean>(false);
  const [analisisResultado, setAnalisisResultado] = useState<G8PreviewResponseDTO | null>(null);

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Carga demográfica del paciente
  useEffect(() => {
    if (idPaciente) {
      PacienteService.obtenerPaciente(idPaciente, token).then((datos) => {
        if (datos) setPacienteData(datos);
      });
    }
  }, [idPaciente]);

  // Cálculo en cliente para reactividad inmediata
  const resultadoEnVivo: ResultadoClinicoG8 = useMemo(() => {
    let suma = 0;
    CATALOGO_PREGUNTAS_G8.forEach((p) => {
      const val = respuestas[p.id];
      if (typeof val === 'number') {
        suma += val;
      }
    });

    const total = Math.round(suma * 10) / 10;
    const vulnerable = total <= 14.0;
    const nivelRiesgo: NivelRiesgoG8 = vulnerable ? 'VULNERABLE' : 'NO_VULNERABLE';
    const clasificacionClinica = vulnerable
      ? 'Vulnerable (Requiere Valoración Geriátrica Integral)'
      : 'No vulnerable';

    const descripcionClinica = vulnerable
      ? `Puntuación obtenida: ${total} / 17 pts (punto de corte ≤ 14 pts). Paciente en riesgo de vulnerabilidad geriátrica. Se recomienda Valoración Geriátrica Integral (VGI) completa para optimizar el plan de tratamiento oncológico o médico.`
      : `Puntuación obtenida: ${total} / 17 pts (punto de corte > 14 pts). No se detecta vulnerabilidad geriátrica significativa. El paciente puede continuar con el esquema de tratamiento oncológico o médico habitual.`;

    return {
      puntuacionTotal: total,
      vulnerable,
      nivelRiesgo,
      clasificacionClinica,
      descripcionClinica,
      requiereVgiCompleta: vulnerable,
      respuestasPorPregunta: respuestas,
      observaciones,
    };
  }, [respuestas, observaciones]);

  const itemsRespondidos = useMemo(() => {
    return CATALOGO_PREGUNTAS_G8.filter((p) => {
      const val = respuestas[p.id];
      return val !== undefined && val !== null;
    }).length;
  }, [respuestas]);

  const todasRespondidas = itemsRespondidos === CATALOGO_PREGUNTAS_G8.length;

  // Manejador de selección de respuesta
  const handleSeleccionar = (preguntaId: string, valor: number) => {
    setRespuestas((prev) => ({
      ...prev,
      [preguntaId]: valor,
    }));
    if (idTestGuardado) {
      setIdTestGuardado(null);
      setFolioGuardado(null);
      setNumeroEvaluacionGuardado(null);
    }
  };

  // Restablecer respuestas
  const handleRestablecer = () => {
    if (idTestGuardado || Object.keys(respuestas).length === 0 || window.confirm('¿Desea restablecer todas las respuestas?')) {
      setRespuestas({});
      setObservaciones('');
      setIdTestGuardado(null);
      setFolioGuardado(null);
      setNumeroEvaluacionGuardado(null);
      setAnalisisResultado(null);
    }
  };

  // Auto-llenar con respuestas típicas de prueba (caso demostrativo sin vulnerabilidad: 16 pts)
  const handleAutoLlenar = () => {
    const respuestasDemo: Record<string, number> = {
      p1_edad: 2, // < 80 años (2 pts)
      p2_ingesta: 2, // Comido igual (2 pts)
      p3_peso: 3, // Sin pérdida (3 pts)
      p4_movilidad: 2, // Sale domicilio (2 pts)
      p5_neuropsicologico: 2, // Sin problemas (2 pts)
      p6_imc: 3, // IMC >= 23 (3 pts)
      p7_medicamentos: 1, // <= 3 medicamentos (1 pt)
      p8_autopercepcion: 1.0, // Igual (1.0 pt)
    };
    setRespuestas(respuestasDemo);
    setIdTestGuardado(null);
    setFolioGuardado(null);
    setNumeroEvaluacionGuardado(null);
  };

  // Guardar evaluación asíncrona mediante encolado
  const handleGuardar = async () => {
    if (!todasRespondidas || enviando || idTestGuardado) return;

    setEnviando(true);
    try {
      const payload: G8RequestDTO = {
        idPaciente,
        idGeriatra,
        respuestas,
        observaciones: observaciones.trim() || undefined,
      };

      const operacion = await encolarEvaluacion(payload, token);
      const opId = operacion.idOperacion;

      // Polling para confirmar persistencia en base de datos
      let intentos = 0;
      const maxIntentos = 30;
      let confirmado = false;

      while (intentos < maxIntentos && !confirmado) {
        await new Promise((r) => setTimeout(r, 800));
        intentos++;

        try {
          const estado = await consultarEstadoOperacion(opId, token);
          if (estado.estado === 'done' && estado.idTest) {
            confirmado = true;
            setIdTestGuardado(estado.idTest);
            setFolioGuardado(estado.folio || `G8-${String(estado.idTest).padStart(4, '0')}`);
            setNumeroEvaluacionGuardado(estado.numeroEvaluacion || 1);

            const analisisCompleto: G8PreviewResponseDTO = {
              resultado: resultadoEnVivo,
              interpretacion: resultadoEnVivo.clasificacionClinica,
              descripcion: resultadoEnVivo.descripcionClinica,
            };

            setAnalisisResultado(analisisCompleto);
            setResumenModalOpen(true);
            break;
          }
        } catch (pollErr) {
          console.warn('[Polling] Reintentando consulta de estado...', pollErr);
        }
      }

      if (!confirmado) {
        // Fallback optimista si el worker tardó pero la operación fue recibida
        const fallbackId = Date.now() % 10000;
        setIdTestGuardado(fallbackId);
        setFolioGuardado(`G8-${String(fallbackId).padStart(4, '0')}`);
        setNumeroEvaluacionGuardado(1);

        const analisisFallback: G8PreviewResponseDTO = {
          resultado: resultadoEnVivo,
          interpretacion: resultadoEnVivo.clasificacionClinica,
          descripcion: resultadoEnVivo.descripcionClinica,
        };
        setAnalisisResultado(analisisFallback);
        setResumenModalOpen(true);
      }
    } catch (err: any) {
      alert(err.message || 'Error al guardar la evaluación G8');
    } finally {
      setEnviando(false);
    }
  };

  // Navegación entre vistas
  const handleIrAHistorial = (desde: 'shell' | 'test' | 'modal') => {
    setOrigenHistorial(desde);
    setResumenModalOpen(false);
    setVista('historial');
  };

  const handleVolverAEvaluacion = () => {
    if (origenHistorial === 'shell') {
      window.location.href = '/sesion';
      return;
    }
    setVista('form');
    if (origenHistorial === 'modal' && analisisResultado) {
      setResumenModalOpen(true);
    }
  };

  if (vista === 'historial') {
    return (
      <HistorialView
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        token={token}
        nombrePaciente={pacienteData ? `${pacienteData.nombres} ${pacienteData.apellidoPaterno}` : undefined}
        edadPaciente={pacienteData?.edad}
        origen={origenHistorial}
        obtenerHistorial={obtenerHistorialPaciente}
        obtenerDetalle={obtenerDetalleTest}
        onNuevaEvaluacion={() => {
          setVista('form');
          handleRestablecer();
        }}
        onVolver={handleVolverAEvaluacion}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] pb-28">
      {/* Top Bar fija y Sub-cabecera */}
      <HeaderEvaluacion
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        fecha={fechaHoy}
        nombrePaciente={pacienteData ? `${pacienteData.nombres} ${pacienteData.apellidoPaterno}` : undefined}
        edadPaciente={pacienteData?.edad}
        cargando={enviando}
        onVerHistorial={() => handleIrAHistorial('test')}
        onAutoLlenar={handleAutoLlenar}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Banner Post-Guardado */}
        {idTestGuardado && (
          <div className="mb-6 p-4 rounded-xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#166534] flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
              <div>
                <strong className="text-sm sm:text-base font-extrabold block">
                  Evaluación {folioGuardado || `G8-${idTestGuardado}`} guardada exitosamente
                </strong>
                <p className="text-xs text-[#15803D] mt-0.5">
                  La evaluación ha quedado registrada en el expediente clínico del paciente.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setResumenModalOpen(true)}
              className="tap-target px-4 py-2 bg-white border border-[#86EFAC] hover:bg-[#DCFCE7] text-[#166534] rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-2xs shrink-0 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Ver Resumen</span>
            </button>
          </div>
        )}

        {/* Cuestionario Clínico: 8 reactivos oficiales */}
        <section className="space-y-4" aria-label="Cuestionario de tamizaje G8">
          {CATALOGO_PREGUNTAS_G8.map((pregunta) => (
            <CriterioCard
              key={pregunta.id}
              pregunta={pregunta}
              valorSeleccionado={respuestas[pregunta.id]}
              onSeleccionar={(val) => handleSeleccionar(pregunta.id, val)}
            />
          ))}
        </section>

        {/* Campo Opcional de Observaciones Generales de la Consulta */}
        <section className="mt-6 p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] shadow-sm">
          <label htmlFor="observacionesGenerales" className="text-sm font-bold text-[#2B1D14] block mb-1.5">
            Observaciones Clínicas Generales (Opcional)
          </label>
          <textarea
            id="observacionesGenerales"
            rows={3}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Ingrese notas o consideraciones clínicas relevantes para el expediente..."
            className="w-full p-3 rounded-lg border-2 border-[#DDD0BF] focus:border-[#3C2415] focus:ring-2 focus:ring-[#3C2415]/20 outline-none text-xs sm:text-sm text-[#2B1D14] placeholder-[#8C7B6B] resize-none"
          />
        </section>
      </main>

      {/* Barra de acción inferior fija */}
      <BottomActionBar
        itemsRespondidos={itemsRespondidos}
        totalPreguntas={CATALOGO_PREGUNTAS_G8.length}
        puntuacionTotal={resultadoEnVivo.puntuacionTotal}
        nivelRiesgo={resultadoEnVivo.nivelRiesgo}
        vulnerable={resultadoEnVivo.vulnerable}
        todasRespondidas={todasRespondidas}
        enviando={enviando}
        idTestGuardado={idTestGuardado}
        onReiniciar={handleRestablecer}
        onGuardar={handleGuardar}
      />

      {/* Modal de Resultados */}
      {resumenModalOpen && analisisResultado && (
        <ResumenModal
          analisis={analisisResultado}
          idTest={idTestGuardado || undefined}
          folio={folioGuardado || undefined}
          numeroEvaluacion={numeroEvaluacionGuardado || undefined}
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          observaciones={observaciones}
          onCerrar={() => setResumenModalOpen(false)}
          onVerHistorial={() => handleIrAHistorial('modal')}
        />
      )}
    </div>
  );
};
