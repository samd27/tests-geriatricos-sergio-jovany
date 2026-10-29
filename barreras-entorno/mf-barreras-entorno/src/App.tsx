import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { CATALOGO_DIMENSIONES } from './data/catalogoPreguntas';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { SeccionCard } from './components/SeccionCard';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { BarrerasApiService } from './services/barrerasService';
import { PreviewResponse, TestPayload, RespuestaPayload } from './types/barreras.types';
import { CheckCircle2 } from 'lucide-react';

interface AppProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idGeriatra = 'G-010',
  idPaciente = 'P-001',
  token = '',
  modo = 'form',
}) => {
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [otrasBarreras, setOtrasBarreras] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [datosPreview, setDatosPreview] = useState<PreviewResponse | null>(null);
  const [idTestGuardado, setIdTestGuardado] = useState<number | null>(null);

  const fechaActual = useMemo(() => new Date().toISOString().split('T')[0], []);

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

  const handleCambiarValor = (id: string, valor: number) => {
    setRespuestas((prev) => ({ ...prev, [id]: valor }));
  };

  const handleCambiarNota = (id: string, nota: string) => {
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

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Guardado Asíncrono con Análisis Directo (Enqueue + Track)
  const ejecutarGuardado = async () => {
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

        if (track.status === 'done') {
          completado = true;
          setIdTestGuardado(track.idTest);
          if (analisis) {
            setDatosPreview(analisis);
          }
          toast.success(`Evaluación guardada exitosamente (Test #${track.idTest})`);
          break;
        } else if (track.status === 'failed') {
          throw new Error(track.error || 'La operación falló al procesarse en el worker');
        }

        await new Promise((res) => setTimeout(res, 500));
      }

      if (!completado && isMountedRef.current) {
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
      <div className="min-h-screen bg-[#FDFBF7] text-[#2B1D14]">
        <Toaster position="top-right" richColors />
        <HistorialView
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          token={token}
          onNuevaEvaluacion={() => setVista('form')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1EB] text-[#2B1D14] pb-16 flex flex-col justify-between">
      <Toaster position="top-right" richColors />

      <div>
        <HeaderEvaluacion
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          fecha={fechaActual}
          totalRespondidas={totalRespondidas}
          totalPreguntas={totalPreguntas}
          cargando={cargando}
          onGuardar={ejecutarGuardado}
          onAutoLlenar={handleAutoLlenar}
          onVerHistorial={() => setVista('historial')}
        />

        <main className="max-w-5xl mx-auto px-4 sm:px-6">
          {/* Banner de Éxito cuando ya se guardó */}
          {idTestGuardado && (
            <div className="mb-6 p-4 bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-xl flex items-center gap-3 text-[#166534] shadow-sm animate-fadeIn">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0" />
              <div>
                <p className="font-bold text-sm">Evaluación Registrada con Éxito</p>
                <p className="text-xs text-[#166534]/90">Identificador clínico oficial asignado: #{idTestGuardado}</p>
              </div>
            </div>
          )}

          {/* Acordeones por Dimensión Clínica */}
          <div className="space-y-4">
            {CATALOGO_DIMENSIONES.map((dim) => (
              <SeccionCard
                key={dim.id}
                seccion={dim}
                respuestas={respuestas}
                notas={notas}
                onCambiarValor={handleCambiarValor}
                onCambiarNota={handleCambiarNota}
              />
            ))}
          </div>

          {/* Sección Final de Otras Barreras */}
          <div className="mt-6 p-5 sm:p-6 bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] shadow-sm">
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
              className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#B8A995] rounded-lg focus:border-[#691C32] text-[#2B1D14] transition-colors outline-none"
            />
          </div>
        </main>
      </div>

      {/* Pie de Plataforma Alineado al Shell */}
      <footer className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
          <div>
            <strong className="text-[#2B1D14]">Plataforma de Valoración Geriátrica Integral</strong>
            <p className="text-[11px] text-[#6A5648] mt-0.5">Alineada a los criterios y metodologías de la Guía de Instrumentos de Evaluación Geriátrica Integral.</p>
          </div>
          <div>
            <span>Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong></span>
          </div>
        </div>
      </footer>

      {/* Modal de Resultados */}
      {datosPreview && (
        <ResumenModal
          datos={datosPreview}
          respuestas={respuestas}
          onCerrar={() => setDatosPreview(null)}
          onVerHistorial={() => setVista('historial')}
        />
      )}
    </div>
  );
};

export default App;
