import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { TipoAntropometria, PreviewResponse, RespuestaItem, TestPayload, PacienteMockData } from './types/mna.types';
import { PREGUNTAS_MNA } from './data/catalogoPreguntas';
import { HeaderEvaluacion } from './components/HeaderEvaluacion';
import { PreguntaItem } from './components/PreguntaItem';
import { AntropometriaSection } from './components/AntropometriaSection';
import { ResumenModal } from './components/ResumenModal';
import { HistorialView } from './components/HistorialView';
import { MnaApiService } from './services/mnaService';
import { PacienteService } from './services/pacienteService';
import { Send, CheckCircle2, RotateCcw, AlertCircle, FileText, Loader2 } from 'lucide-react';

export interface AppProps {
  idPaciente?: string;
  idGeriatra?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

export const App: React.FC<AppProps> = ({
  idPaciente = process.env.NODE_ENV !== 'production' ? 'P-001' : '',
  idGeriatra = process.env.NODE_ENV !== 'production' ? 'G-010' : '',
  token = '',
  modo = 'form',
}) => {
  // Estado de respuestas individuales (A a E) - Inicialmente vacío para que no vengan preseleccionadas
  const [respuestas, setRespuestas] = useState<Record<string, { valor: number; nota: string }>>({});

  // Estado del apartado antropométrico F - Inicialmente vacío
  const [tipoF, setTipoF] = useState<TipoAntropometria>('F1_IMC');
  const [pesoKg, setPesoKg] = useState<number | undefined>(undefined);
  const [tallaM, setTallaM] = useState<number | undefined>(undefined);
  const [circunferenciaPantorrillaCm, setCircunferenciaPantorrillaCm] = useState<number | undefined>(undefined);
  const [notaF, setNotaF] = useState<string>('');

  // Observaciones generales
  // Estado de datos precargados del expediente (mock de pacientes)

  const [pacienteInfo, setPacienteInfo] = useState<PacienteMockData | null>(null);

  const [cargandoPaciente, setCargandoPaciente] = useState<boolean>(false);



  const [observaciones, setObservaciones] = useState<string>('');

  // Estados de control de UI
  const [vista, setVista] = useState<'form' | 'historial'>(modo);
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
      setVista(modo);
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
    setRespuestas({});
    setTipoF('F1_IMC');
    setPesoKg(undefined);
    setTallaM(undefined);
    setCircunferenciaPantorrillaCm(undefined);
    setNotaF('');
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setOrigenHistorial('test');
    setVista('form');
  };

  const fechaHoy = useMemo(() => new Date().toISOString().split('T')[0], []);



  // Cargar datos demograficos y antropometricos iniciales del mock de pacientes

  useEffect(() => {

    let cancelado = false;

    if (idPaciente) {

      setCargandoPaciente(true);

      PacienteService.obtenerPaciente(idPaciente, token)

        .then((datos) => {

          if (!cancelado && datos) {

            setPacienteInfo(datos);

            // Autocompletar peso y estatura del expediente

            if (datos.peso !== undefined && datos.peso !== null) {

              setPesoKg(datos.peso);

            }

            if (datos.estatura !== undefined && datos.estatura !== null) {

              setTallaM(datos.estatura);

            }

            toast.info(`Expediente precargado: ${datos.nombres} ${datos.apellidoPaterno}`, {

              description: `Edad: ${datos.edad} años | Peso: ${datos.peso} kg | Estatura: ${datos.estatura} m. Modifícalos en el formulario si cambiaron.`,

              duration: 5000,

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

  }, [idPaciente]);

  // Cálculo en vivo del IMC
  const imcCalculado = useMemo(() => {
    if (pesoKg && tallaM && tallaM > 0) {
      return Number((pesoKg / (tallaM * tallaM)).toFixed(2));
    }
    return undefined;
  }, [pesoKg, tallaM]);

  // Cálculo en vivo de la puntuación de F (solo si tiene valores válidos)
  const puntajeF = useMemo(() => {
    if (tipoF === 'F2_PANTORRILLA') {
      if (circunferenciaPantorrillaCm !== undefined && circunferenciaPantorrillaCm > 0) {
        return circunferenciaPantorrillaCm >= 31.0 ? 3 : 0;
      }
      return undefined;
    } else {
      if (imcCalculado !== undefined) {
        if (imcCalculado < 19.0) return 0;
        if (imcCalculado < 21.0) return 1;
        if (imcCalculado < 23.0) return 2;
        return 3;
      }
      return undefined;
    }
  }, [tipoF, circunferenciaPantorrillaCm, imcCalculado]);

  // Validación de apartado F respondido
  const fRespondido = useMemo(() => {
    if (tipoF === 'F2_PANTORRILLA') {
      return circunferenciaPantorrillaCm !== undefined && circunferenciaPantorrillaCm > 0;
    }
    return pesoKg !== undefined && pesoKg > 0 && tallaM !== undefined && tallaM > 0;
  }, [tipoF, circunferenciaPantorrillaCm, pesoKg, tallaM]);

  // Total de apartados respondidos (0 a 6)
  const itemsRespondidos = useMemo(() => {
    let count = 0;
    PREGUNTAS_MNA.forEach((p) => {
      if (respuestas[p.id]?.valor !== undefined) count++;
    });
    if (fRespondido) count++;
    return count;
  }, [respuestas, fRespondido]);

  const todasRespondidas = itemsRespondidos === 6;
  const porcentaje = Math.round((itemsRespondidos / 6) * 100);

  // Cálculo en vivo de la puntuación total (0-14)
  const puntuacionTotal = useMemo(() => {
    const scoreA = respuestas['ITEM_A']?.valor ?? 0;
    const scoreB = respuestas['ITEM_B']?.valor ?? 0;
    const scoreC = respuestas['ITEM_C']?.valor ?? 0;
    const scoreD = respuestas['ITEM_D']?.valor ?? 0;
    const scoreE = respuestas['ITEM_E']?.valor ?? 0;
    const scoreF = puntajeF ?? 0;
    return Math.min(14, scoreA + scoreB + scoreC + scoreD + scoreE + scoreF);
  }, [respuestas, puntajeF]);

  // Categoría diagnóstica en tiempo real según el puntaje
  const badgeClasificacion = useMemo(() => {
    if (itemsRespondidos === 0) {
      return { cls: 'bg-[#EDE6DC] text-[#5C4331] border-[#DDD3C4]', texto: 'Sin responder' };
    }
    if (puntuacionTotal >= 12) {
      return { cls: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]', texto: 'Normal' };
    }
    if (puntuacionTotal >= 8) {
      return { cls: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]', texto: 'Riesgo' };
    }
    return { cls: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]', texto: 'Desnutrición' };
  }, [itemsRespondidos, puntuacionTotal]);

  // Manejadores de cambios
  const handleSelectOpcion = (idPregunta: string, valor: number) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setRespuestas((prev) => ({
      ...prev,
      [idPregunta]: { valor, nota: prev[idPregunta]?.nota || '' },
    }));
  };

  const handleNotaChange = (idPregunta: string, nota: string) => {
    if (idTestGuardado) {
      setIdTestGuardado(undefined);
      setFolioGuardado(undefined);
      setNumeroEvaluacionGuardado(undefined);
    }
    setRespuestas((prev) => ({
      ...prev,
      [idPregunta]: { valor: prev[idPregunta]?.valor ?? 0, nota },
    }));
  };

  // Autocompletar para pruebas o simulación rápida
  const handleAutoLlenar = () => {
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    setRespuestas({
      ITEM_A: { valor: 2, nota: 'Apetito normal, ingesta estable' },
      ITEM_B: { valor: 3, nota: 'Sin variación ponderal en 3 meses' },
      ITEM_C: { valor: 2, nota: 'Deambulación independiente' },
      ITEM_D: { valor: 2, nota: 'Sin enfermedades agudas ni estrés reciente' },
      ITEM_E: { valor: 2, nota: 'Sin deterioro cognitivo ni depresión' },
    });
    setTipoF('F1_IMC');
    setPesoKg(68.0);
    setTallaM(1.65);
    setNotaF('Mediciones antropométricas en consulta');
    toast.success('Formulario completado con datos de simulación clínica');
  };

  // Restablecer formulario
  const handleReiniciar = () => {
    if (!idTestGuardado && itemsRespondidos > 0 && !window.confirm('¿Desea restablecer todas las respuestas del test?')) {
      return;
    }
    setRespuestas({});
    setPesoKg(undefined);
    setTallaM(undefined);
    setCircunferenciaPantorrillaCm(undefined);
    setNotaF('');
    setObservaciones('');
    setIdTestGuardado(undefined);
    setFolioGuardado(undefined);
    setNumeroEvaluacionGuardado(undefined);
    setModalResumen(null);
    toast.info('Formulario restablecido');
  };

  // Construir payload
  const construirPayload = (): TestPayload => {
    const respuestasArray: RespuestaItem[] = PREGUNTAS_MNA.map((p) => {
      const resp = respuestas[p.id];
      return {
        seccion: p.id,
        valor: resp?.valor ?? 0,
        nota: resp?.nota ? resp.nota.trim() : undefined,
      };
    });

    let tallaAjustada = tallaM;
    if (tallaAjustada && tallaAjustada > 3.0) {
      tallaAjustada = Number((tallaAjustada / 100).toFixed(2));
    }

    if (tipoF === 'F2_PANTORRILLA') {
      respuestasArray.push({
        seccion: 'ITEM_F2',
        valor: puntajeF ?? 0,
        nota: notaF.trim() || undefined,
      });
    } else {
      respuestasArray.push({
        seccion: 'ITEM_F1',
        valor: puntajeF ?? 0,
        nota: notaF.trim() || undefined,
      });
    }

    return {
      idPaciente: (idPaciente && idPaciente.trim().length > 0) ? idPaciente : 'P-001',
      fechaCreacion: fechaHoy,
      tipoF,
      pesoKg: tipoF === 'F1_IMC' ? pesoKg : undefined,
      tallaM: tipoF === 'F1_IMC' ? tallaAjustada : undefined,
      circunferenciaPantorrillaCm: tipoF === 'F2_PANTORRILLA' ? circunferenciaPantorrillaCm : undefined,
      notaF: notaF.trim() || undefined,
      observaciones: observaciones.trim() || undefined,
      respuestas: respuestasArray,
    };
  };

  // Guardar evaluación clínica
  const handleGuardarEvaluacion = async () => {
    if (idTestGuardado) {
      toast.info('Esta evaluación ya ha sido guardada en la base de datos');
      return;
    }

    // Validar ítems de la A a la E
    for (const p of PREGUNTAS_MNA) {
      if (respuestas[p.id]?.valor === undefined) {
        toast.error(`Falta responder el apartado ${p.letra}: ${p.titulo}`);
        return;
      }
    }

    // Validar apartado F
    if (!fRespondido) {
      if (tipoF === 'F1_IMC') {
        toast.error('Debe ingresar peso y talla para calcular el IMC del apartado F1');
      } else {
        toast.error('Debe ingresar la circunferencia de pantorrilla para el apartado F2');
      }
      return;
    }

    const payload = construirPayload();
    setEnviando(true);

    try {
      const idempotencyKey = `idemp-mna-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const resp = await MnaApiService.encolarTest(payload, token, idempotencyKey);
      const operation_id = resp.operation_id;
      const analisis = resp.analisis;

      toast.success('Evaluación MNA®-SF registrada y encolada con éxito');

      // Espera inicial de procesamiento asíncrono
      await new Promise((res) => setTimeout(res, 350));

      let completado = false;
      let intentos = 0;
      const maxIntentos = 20;

      while (!completado && intentos < maxIntentos) {
        intentos++;
        try {
          const track = await MnaApiService.consultarTrack(operation_id, token);
          const est = (track as any).estado || (track as any).status;
          if (est === 'done') {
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
          } else if (est === 'failed') {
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
      console.error('Error al guardar evaluación:', error);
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
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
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

      {/* Cabecera institucional con diseño oficial INGER / EC0964 */}
      <HeaderEvaluacion
        idPaciente={idPaciente}
        idGeriatra={idGeriatra}
        fecha={fechaHoy}
        totalRespondidas={itemsRespondidos}
        totalPreguntas={6}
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
                  Evaluación #{numeroEvaluacionGuardado ?? idTestGuardado}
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
            El <strong>MNA®-SF (Mini-Nutritional Assessment - Short Form)</strong> es el instrumento de referencia validado para el cribaje nutricional rápido en adultos mayores en el primer nivel de atención. Identifica precozmente desnutrición o riesgo de desarrollarla antes de que ocurran cambios clínicos visibles.
          </p>
        </section>

        {/* Bloque de Ítems A al E */}
        <div className="space-y-4">
          {PREGUNTAS_MNA.map((pregunta) => (
            <PreguntaItem
              key={pregunta.id}
              pregunta={pregunta}
              valorSeleccionado={respuestas[pregunta.id]?.valor}
              nota={respuestas[pregunta.id]?.nota}
              onSelect={(val) => handleSelectOpcion(pregunta.id, val)}
              onNotaChange={(nota) => handleNotaChange(pregunta.id, nota)}
            />
          ))}
        </div>

        {/* Apartado F: Antropometría (F1 IMC o F2 Pantorrilla) */}
        <AntropometriaSection
          tipoF={tipoF}
          pesoKg={pesoKg}
          tallaM={tallaM}
          circunferenciaPantorrillaCm={circunferenciaPantorrillaCm}
          puntajeF={puntajeF}
          imcCalculado={imcCalculado}
          notaF={notaF}
          onTipoFChange={setTipoF}
          onPesoChange={setPesoKg}
          onTallaChange={setTallaM}
          onCircunferenciaChange={setCircunferenciaPantorrillaCm}
          onNotaFChange={setNotaF}
        />

        {/* Observaciones generales de la consulta */}
        <section className="p-4 sm:p-5 bg-white rounded-xl border-2 border-[#DDD0BF] transition-all hover:border-[#8D5B36] shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-[#7B4D29]" />
            <h3 className="text-sm sm:text-base font-bold text-[#2B1D14]">
              Observaciones Clínicas Generales (Opcional)
            </h3>
          </div>
          <p className="text-xs text-[#5C4331] mb-2">
            Plan de intervención nutricional, factores de riesgo complementarios o indicaciones al cuidador primario.
          </p>
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value.slice(0, 255))}
            placeholder="Anotaciones globales de la evaluación nutricional..."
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
          aria-label="Progreso de la evaluación nutricional"
        >
          <div
            className={`h-full transition-all duration-300 ease-out ${
              todasRespondidas ? 'bg-[#16A34A]' : 'bg-[#7B4D29]'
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
                <span>{itemsRespondidos} de 6 apartados</span>
                <span className="text-[#8C7A6B]">·</span>
                <span className="text-xs font-semibold text-[#5C4331]">
                  {todasRespondidas ? 'Completo para guardar' : `${6 - itemsRespondidos} pendiente${6 - itemsRespondidos > 1 ? 's' : ''}`}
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
                  <span className="text-xs font-semibold text-[#5C4331]">/ 14 pts</span>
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
                  : 'Responda los 6 apartados para guardar'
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
          idPaciente={idPaciente}
          idGeriatra={idGeriatra}
          idTest={idTestGuardado}
          folio={folioGuardado}
          numeroEvaluacion={numeroEvaluacionGuardado}
          onClose={() => setModalAbierto(false)}
          onVerHistorial={() => handleVerHistorial('modal')}
        />
      )}
    </div>
  );
};

export default App;
