import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { CATALOGO_DIMENSIONES } from './data/catalogoPreguntas';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { SeccionCard } from './components/SeccionCard';
import { ResumenModal } from './components/ResumenModal';
import { BarrerasApiService } from './services/barrerasService';
import { CheckCircle2 } from 'lucide-react';

interface AppProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
}

export const App: React.FC<AppProps> = ({
  idGeriatra = 'G-010',
  idPaciente = 'P-001',
  token = '',
}) => {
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

  // 1. Cálculo en memoria (Preview)
  const ejecutarPreview = async () => {
    try {
      setCargando(true);
      const payload = construirPayload();
      const resultado = await BarrerasApiService.obtenerPreview(payload, token);
      setDatosPreview(resultado);
      toast.success('Cálculo preliminar generado');
    } catch (err: any) {
      toast.error(err.message || 'Error calculando vista previa');
    } finally {
      setCargando(false);
    }
  };

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 2. Encolamiento Asíncrono y Rastreo (Enqueue + Track)
  const ejecutarGuardado = async () => {
    if (totalRespondidas < totalPreguntas) {
      toast.warning(`Aún restan ${totalPreguntas - totalRespondidas} preguntas por responder.`);
    }

    try {
      setCargando(true);
      const payload = construirPayload();
      const idempotencyKey = `idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const { operation_id } = await BarrerasApiService.encolarTest(payload, token, idempotencyKey);
      toast.info('Evaluación encolada para procesamiento asíncrono');

      // Bucle de sondeo del endpoint /track con verificación de montaje
      let completado = false;
      let intentos = 0;
      const maxIntentos = 30;

      while (!completado && intentos < maxIntentos && isMountedRef.current) {
        await new Promise((res) => setTimeout(res, 2000));
        if (!isMountedRef.current) break;
        intentos++;

        const track = await BarrerasApiService.consultarTrack(operation_id, token);
        if (!isMountedRef.current) break;

        if (track.status === 'done') {
          completado = true;
          setIdTestGuardado(track.idTest);
          toast.success(`Evaluación guardada exitosamente (Test #${track.idTest})`);
        } else if (track.status === 'failed') {
          throw new Error(track.error || 'La operación falló al procesarse en el worker');
        }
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
          onPreview={ejecutarPreview}
          onGuardar={ejecutarGuardado}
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
            <label htmlFor="otras-barreras" className="block text-sm font-bold text-[#3C2415] mb-2">
              Otras barreras del entorno no contempladas en las secciones anteriores:
            </label>
            <textarea
              id="otras-barreras"
              rows={3}
              maxLength={255}
              value={otrasBarreras}
              onChange={(e) => setOtrasBarreras(e.target.value)}
              placeholder="Describa factores particulares del entorno (ej. obras públicas inconclusas, ausencia de alumbrado público, fauna nociva)..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#B8A995] rounded-lg focus:border-[#691C32] text-[#2B1D14] transition-colors outline-none"
            />
          </div>
        </main>
      </div>

      {/* Pie Institucional Oficial */}
      <footer className="mt-12 bg-[#EDE6DC] border-t-2 border-[#C9BBA7] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-[#5C4331] gap-2">
          <div>
            <strong className="text-[#2B1D14]">Instituto Nacional de Geriatría &middot; Secretaría de Salud</strong>
            <p className="text-[11px] text-[#6A5648] mt-0.5">Estándar oficial EC0964 para la Valoración Geriátrica Integral del entorno y movilidad.</p>
          </div>
          <div>
            <span>Expediente en consulta: <strong className="text-[#2B1D14]">{idPaciente}</strong></span>
          </div>
        </div>
      </footer>

      {/* Modal de Resultados */}
      {datosPreview && (
        <ResumenModal datos={datosPreview} onCerrar={() => setDatosPreview(null)} />
      )}
    </div>
  );
};

export default App;
