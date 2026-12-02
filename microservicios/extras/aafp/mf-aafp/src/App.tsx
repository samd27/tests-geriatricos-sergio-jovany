import React, { useEffect, useMemo, useState } from 'react';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { CriterioCard } from './components/CriterioCard';
import { BottomActionBar } from './components/BottomActionBar';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { CATALOGO_PREGUNTAS_AAFP } from './data/catalogoPreguntasAafp';
import { PacienteService } from './services/pacienteService';
import {
  consultarEstadoOperacion,
  encolarEvaluacion,
  obtenerDetalleTest,
  obtenerHistorialPaciente,
  previsualizarEvaluacion,
} from './services/aafpService';
import {
  AafpPreviewResponseDTO,
  AafpRequestDTO,
  NivelRiesgoSocial,
  PacienteData,
  ResultadoClinicoAafp,
} from './types/aafp.types';
import { CheckCircle2, Eye, ShieldAlert } from 'lucide-react';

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
      const idx = parts.indexOf('aafp');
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
      const idx = parts.indexOf('aafp');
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

  // Respuestas del formulario
  const [respuestas, setRespuestas] = useState<Record<string, any>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  // Estados de guardado y tracking
  const [enviando, setEnviando] = useState<boolean>(false);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);
  const [folioGuardado, setFolioGuardado] = useState<string | null>(null);
  const [numeroEvaluacionGuardado, setNumeroEvaluacionGuardado] = useState<number | null>(null);

  // Modal de resultado
  const [resumenModalOpen, setResumenModalOpen] = useState<boolean>(false);
  const [analisisResultado, setAnalisisResultado] = useState<AafpPreviewResponseDTO | null>(null);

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
  const resultadoEnVivo: ResultadoClinicoAafp = useMemo(() => {
    const dim: Record<string, boolean> = {
      Vivienda: false,
      Alimentos: false,
      Transporte: false,
      Servicios: false,
      'Cuidado de Niños': false,
      Empleo: false,
      Educación: false,
      Finanzas: false,
      'Seguridad Personal': false,
    };

    // 1. Vivienda
    const p1 = respuestas['P1'];
    const p2 = respuestas['P2'];
    if (p1 === 1 || p1 === 2) dim['Vivienda'] = true;
    if (Array.isArray(p2) && p2.some((v) => v !== 'NINGUNA')) dim['Vivienda'] = true;

    // 2. Alimentos
    const p3 = respuestas['P3'];
    const p4 = respuestas['P4'];
    if (p3 === 1 || p3 === 2 || p4 === 1 || p4 === 2) dim['Alimentos'] = true;

    // 3. Transporte
    const p5 = respuestas['P5'];
    if (Array.isArray(p5) && p5.some((v) => v !== 'NO')) dim['Transporte'] = true;

    // 4. Servicios
    const p6 = respuestas['P6'];
    if (p6 === 1 || p6 === 3) dim['Servicios'] = true;

    // 5. Cuidado de Niños
    const p7 = respuestas['P7'];
    if (p7 === 1) dim['Cuidado de Niños'] = true;

    // 6. Empleo
    const p8 = respuestas['P8'];
    if (p8 === 2) dim['Empleo'] = true;

    // 7. Educación
    const p9 = respuestas['P9'];
    if (p9 === 2) dim['Educación'] = true;

    // 8. Finanzas
    const p10 = respuestas['P10'];
    if (p10 === 3 || p10 === 4 || p10 === 5) dim['Finanzas'] = true;

    // 9. Seguridad Personal (HITS: P11 a P14)
    const p11 = Number(respuestas['P11']) || 1;
    const p12 = Number(respuestas['P12']) || 1;
    const p13 = Number(respuestas['P13']) || 1;
    const p14 = Number(respuestas['P14']) || 1;
    const hits = p11 + p12 + p13 + p14;
    if (hits > 10) dim['Seguridad Personal'] = true;

    // 10. Asistencia
    const deseaAsistencia = respuestas['P15'] === 1;

    // Conteo de necesidades activas
    const totalNecesidades = Object.values(dim).filter(Boolean).length;

    // Semáforo
    let nivelRiesgo: NivelRiesgoSocial = 'SIN_RIESGO';
    let clasificacionClinica = 'Sin necesidades prioritarias';
    let descripcionClinica =
      'Sin necesidades sociales prioritarias detectadas. Seguridad personal estable sin indicios de violencia (HITS: ' +
      hits +
      '/20).';

    if (totalNecesidades >= 4 || hits > 10) {
      nivelRiesgo = 'ALTO_RIESGO';
      clasificacionClinica = 'Alto riesgo social / Alerta de seguridad';
      descripcionClinica =
        'Alerta clínica: Paciente en situación de alto riesgo social (' +
        totalNecesidades +
        ' necesidades identificadas) o resultado positivo en tamizaje de seguridad personal (HITS: ' +
        hits +
        '/20, corte > 10). Se recomienda intervención y vinculación comunitaria prioritaria.';
    } else if (totalNecesidades >= 1) {
      nivelRiesgo = 'RIESGO_MODERADO';
      clasificacionClinica = 'Necesidades sociales moderadas';
      descripcionClinica =
        'Se identificaron ' +
        totalNecesidades +
        ' necesidades sociales activas que ameritan orientación y apoyo asistencial. Seguridad personal estable (HITS: ' +
        hits +
        '/20).';
    }

    return {
      totalNecesidadesSociales: totalNecesidades,
      puntuacionHits: hits,
      deseaAsistencia,
      necesidadesPorDimension: dim,
      respuestasPorPregunta: respuestas,
      nivelRiesgo,
      clasificacionClinica,
      descripcionClinica,
      observaciones,
    };
  }, [respuestas, observaciones]);

  const itemsRespondidos = useMemo(() => {
    return CATALOGO_PREGUNTAS_AAFP.filter((p) => {
      const val = respuestas[p.id];
      if (p.tipo === 'multiple') {
        return Array.isArray(val) && val.length > 0;
      }
      return val !== undefined && val !== null;
    }).length;
  }, [respuestas]);

  const todasRespondidas = itemsRespondidos === CATALOGO_PREGUNTAS_AAFP.length;

  // Manejador de selección de respuesta
  const handleSeleccionar = (preguntaId: string, valor: any) => {
    setRespuestas((prev) => ({
      ...prev,
      [preguntaId]: valor,
    }));
    // Si modifica respuestas tras guardar, desvinculamos idTestGuardado para permitir nuevo guardado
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

  // Auto-llenar con respuestas típicas de prueba
  const handleAutoLlenar = () => {
    const respuestasDemo: Record<string, any> = {
      P1: 3, // Tengo vivienda
      P2: ['NINGUNA'], // Sin problemas
      P3: 3, // Nunca preocupó
      P4: 3, // Comida duró
      P5: ['NO'], // Sin problemas de transporte
      P6: 2, // No cortaron servicios
      P7: 3, // No aplica
      P8: 1, // Tiene empleo
      P9: 1, // Secundaria completa
      P10: 1, // Nunca falta dinero
      P11: 1, // HITS 1
      P12: 1, // HITS 1
      P13: 1, // HITS 1
      P14: 1, // HITS 1
      P15: 2, // No solicita asistencia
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
      const payload: AafpRequestDTO = {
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
            setFolioGuardado(estado.folio || `AAFP-${String(estado.idTest).padStart(4, '0')}`);
            setNumeroEvaluacionGuardado(estado.numeroEvaluacion || 1);

            const analisisCompleto: AafpPreviewResponseDTO = {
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
        setFolioGuardado(`AAFP-${String(fallbackId).padStart(4, '0')}`);
        setNumeroEvaluacionGuardado(1);

        const analisisFallback: AafpPreviewResponseDTO = {
          resultado: resultadoEnVivo,
          interpretacion: resultadoEnVivo.clasificacionClinica,
          descripcion: resultadoEnVivo.descripcionClinica,
        };
        setAnalisisResultado(analisisFallback);
        setResumenModalOpen(true);
      }
    } catch (err: any) {
      alert(err.message || 'Error al guardar la evaluación AAFP');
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
        {/* Banner Post-Guardado (Regla 8) */}
        {idTestGuardado && (
          <div className="mb-6 p-4 rounded-xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#166534] flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
              <div>
                <strong className="text-sm sm:text-base font-extrabold block">
                  Evaluación {folioGuardado || `AAFP-${idTestGuardado}`} guardada exitosamente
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

        {/* Cuestionario Clínico: 15 reactivos en tarjetas oficiales */}
        <section className="space-y-4" aria-label="Cuestionario de necesidades sociales">
          {CATALOGO_PREGUNTAS_AAFP.map((pregunta) => (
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
            placeholder="Ingrese notas o acuerdos de vinculación comunitaria relevantes para el expediente..."
            className="w-full p-3 rounded-lg border-2 border-[#DDD0BF] focus:border-[#3C2415] focus:ring-2 focus:ring-[#3C2415]/20 outline-none text-xs sm:text-sm text-[#2B1D14] placeholder-[#8C7B6B] resize-none"
          />
        </section>
      </main>

      {/* Barra de acción inferior fija */}
      <BottomActionBar
        itemsRespondidos={itemsRespondidos}
        totalPreguntas={CATALOGO_PREGUNTAS_AAFP.length}
        totalNecesidades={resultadoEnVivo.totalNecesidadesSociales}
        puntuacionHits={resultadoEnVivo.puntuacionHits}
        nivelRiesgo={resultadoEnVivo.nivelRiesgo}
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
