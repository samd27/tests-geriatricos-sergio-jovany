import React, { useState, useEffect } from 'react';
import { HistorialItem, TestDetalleResponse } from '../types/maltrato.types';
import { MaltratoApiService } from '../services/maltratoService';
import { TODAS_LAS_PREGUNTAS } from '../data/catalogoPreguntas';
import {
  History,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Eye,
  X,
  Printer,
  ArrowLeft,
  Loader2,
  FileText,
  User,
} from 'lucide-react';

interface Props {
  idPaciente: string;
  token?: string;
  onVolverAlFormulario: () => void;
}

export const HistorialView: React.FC<Props> = ({
  idPaciente,
  token = '',
  onVolverAlFormulario,
}) => {
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de Detalle
  const [testSeleccionado, setTestSeleccionado] = useState<TestDetalleResponse | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [detallesMap, setDetallesMap] = useState<Record<number, TestDetalleResponse>>({});

  useEffect(() => {
    cargarHistorial();
  }, [idPaciente]);

  const cargarHistorial = async () => {
    setCargando(true);
    setError(null);
    try {
      const items = await MaltratoApiService.obtenerHistorial(idPaciente, token);
      setHistorial(items);
    } catch (e: any) {
      setError(e.message || 'No se pudo cargar el historial del paciente');
    } finally {
      setCargando(false);
    }
  };

  const abrirDetalle = async (idTest: number) => {
    if (detallesMap[idTest]) {
      setTestSeleccionado(detallesMap[idTest]);
      return;
    }

    try {
      setCargandoDetalle(true);
      const det = await MaltratoApiService.obtenerDetalle(idTest, token);
      setTestSeleccionado(det);
      setDetallesMap((prev) => ({ ...prev, [idTest]: det }));
    } catch (e: any) {
      alert(e.message || 'Error al obtener el detalle de la evaluación');
    } finally {
      setCargandoDetalle(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      {/* Barra de Navegación del Historial */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6 no-print">
        <button
          type="button"
          onClick={onVolverAlFormulario}
          className="tap-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
        >
          <ArrowLeft className="w-4 h-4 text-[#7B4D29]" />
          <span>Volver a Nueva Evaluación</span>
        </button>

        <div className="inline-flex items-center gap-2 bg-[#EDE6DC] border border-[#DDD3C4] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5C4331]">
          <User className="w-4 h-4 text-[#7B4D29]" />
          <span>Expediente: <strong>{idPaciente}</strong></span>
        </div>
      </div>

      {/* Encabezado del Historial */}
      <div className="bg-[#FAF7F2] rounded-2xl border border-[#DDD0BF] p-5 sm:p-6 mb-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#5A3A25] text-white flex items-center justify-center shrink-0">
            <History className="w-5 h-5 text-[#C8AD8D]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1D14]">
              Historial de Evaluaciones de Maltrato Geriátrico
            </h1>
            <p className="text-xs sm:text-sm text-[#5C4331]">
              Registro cronológico de evaluaciones aplicadas al paciente {idPaciente}.
            </p>
          </div>
        </div>
      </div>

      {/* Estados: Cargando / Error / Vacío / Lista */}
      {cargando ? (
        <div className="flex flex-col items-center justify-center py-16 text-[#5C4331]">
          <Loader2 className="w-8 h-8 animate-spin text-[#B38E5D] mb-3" />
          <p className="text-sm font-semibold">Cargando evaluaciones previas...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-center">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-[#DC2626]" />
          <p className="font-bold text-sm mb-2">{error}</p>
          <button
            type="button"
            onClick={cargarHistorial}
            className="px-4 py-2 bg-[#DC2626] text-white rounded-xl text-xs font-bold hover:bg-[#B91C1C]"
          >
            Reintentar
          </button>
        </div>
      ) : historial.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#FAF7F2] border border-[#DDD0BF] text-center text-[#5C4331]">
          <FileText className="w-12 h-12 mx-auto mb-3 text-[#B38E5D]/60" />
          <h3 className="text-base font-bold text-[#2B1D14] mb-1">Sin evaluaciones registradas</h3>
          <p className="text-xs sm:text-sm max-w-md mx-auto mb-4">
            Este paciente no cuenta con evaluaciones previas de la Escala Geriátrica de Maltrato en el sistema.
          </p>
          <button
            type="button"
            onClick={onVolverAlFormulario}
            className="px-4 py-2.5 bg-[#5A3A25] text-white rounded-xl text-xs font-bold hover:bg-[#6E482F]"
          >
            Aplicar Primera Evaluación
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {historial.map((item) => {
            const esPositivo = item.maltratoDetectado;
            return (
              <div
                key={item.idTest}
                className="bg-[#FAF7F2] rounded-2xl border border-[#DDD0BF] p-4 sm:p-5 hover:border-[#8D5B36] transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      esPositivo ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F0FDF4] text-[#15803D]'
                    }`}
                  >
                    {esPositivo ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-bold text-[#5A3A25] bg-[#EDE6DC] px-2 py-0.5 rounded-md">
                        Folio #{item.idTest}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#5C4331]">
                        <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" />
                        {item.fecha}
                      </span>
                      <span className="text-xs text-[#5C4331]">
                        · Evaluador: <strong>{item.idGeriatra}</strong>
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-[#2B1D14]">
                      {item.interpretacion}
                    </h3>

                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="text-xs font-bold text-[#2B1D14]">
                        Positivos: {item.totalPositivos} / 22
                      </span>
                      {item.dominiosAfectados && item.dominiosAfectados.map((d) => (
                        <span
                          key={d}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                  <button
                    type="button"
                    onClick={() => abrirDetalle(item.idTest)}
                    disabled={cargandoDetalle}
                    className="tap-target px-4 py-2 bg-white hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                  >
                    <Eye className="w-4 h-4 text-[#7B4D29]" />
                    <span>Ver Detalle Completo</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalle Completo del Test Histórico */}
      {testSeleccionado && (
        <div
          className="fixed inset-0 z-50 bg-[#3C2415]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-historial-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTestSeleccionado(null);
          }}
        >
          <div className="bg-[#FAF7F2] rounded-2xl max-w-3xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-[#D5C9B8] overflow-hidden my-auto animate-fadeIn">
            {/* Cabecera del Modal de Detalle */}
            <div className="p-4 sm:p-5 border-b border-[#DDD3C4] bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#5A3A25] text-white flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#C8AD8D]" />
                </div>
                <div>
                  <h3 id="modal-historial-titulo" className="text-base sm:text-lg font-bold text-[#2B1D14]">
                    Detalle Clínico de Evaluación #{testSeleccionado.idTest}
                  </h3>
                  <span className="text-xs text-[#5C4331]">
                    Fecha: {testSeleccionado.fechaCreacion} · Paciente: {testSeleccionado.idPaciente} · Evaluador: {testSeleccionado.idGeriatra}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="p-1.5 text-[#7B4D29] hover:text-[#2B1D14] hover:bg-[#EDE6DC] rounded-lg transition-colors cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido del Detalle Clínico */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {/* Tarjeta de Calificación Global */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  testSeleccionado.resultado.maltratoDetectado
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                }`}
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider block">Diagnóstico</span>
                  <strong className="text-base sm:text-lg block">{testSeleccionado.interpretacion}</strong>
                  <span className="text-xs font-semibold">{testSeleccionado.resultado.totalPositivos} reactivos positivos de 22</span>
                </div>
                <div className="text-right bg-white/70 px-3 py-1.5 rounded-lg border border-current">
                  <span className="text-[10px] font-bold block">Puntaje</span>
                  <span className="text-xl font-black">{testSeleccionado.resultado.totalPositivos} / 22</span>
                </div>
              </div>

              {/* Lista Detallada de los 22 Reactivos */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7B4D29] mb-2.5">
                  Respuestas de los 22 Reactivos
                </h4>
                <div className="space-y-2">
                  {TODAS_LAS_PREGUNTAS.map((p) => {
                    const valor = testSeleccionado.respuestas[p.id] ?? 0;
                    const detalle = testSeleccionado.detallesAfectaciones?.[p.id];
                    const esSi = valor === 1;

                    return (
                      <div
                        key={p.id}
                        className={`p-3 rounded-xl border text-xs ${
                          esSi
                            ? 'bg-[#FEF2F2]/60 border-[#FECACA]'
                            : 'bg-white border-[#DDD0BF]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-[#2B1D14]">
                            {p.numero}. {p.enunciado}
                          </span>
                          <span
                            className={`font-black uppercase px-2 py-0.5 rounded shrink-0 ${
                              esSi ? 'bg-[#DC2626] text-white' : 'bg-[#5A3A25] text-white'
                            }`}
                          >
                            {esSi ? '1. Sí' : '0. No'}
                          </span>
                        </div>

                        {/* Desglose B, C, D, E si fue Sí */}
                        {esSi && detalle && (
                          <div className="mt-2 pt-2 border-t border-[#FECACA] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#5C4331]">
                            <div>
                              <span className="font-bold block text-[#2B1D14]">B. Frecuencia:</span>
                              <span>{detalle.frecuencia === 1 ? 'Una vez' : detalle.frecuencia === 2 ? 'Pocas veces' : detalle.frecuencia === 3 ? 'Muchas veces' : 'No respondió'}</span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">C. Temporalidad:</span>
                              <span>{detalle.anios === 98 ? 'No recuerda' : `${detalle.anios} año(s)`}</span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">D. Parentesco:</span>
                              <span>{detalle.parentesco || 'No especificado'}</span>
                            </div>
                            <div>
                              <span className="font-bold block text-[#2B1D14]">E. Sexo agresor:</span>
                              <span>{detalle.sexoAgresor || 'No especificado'}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pie del Modal */}
            <div className="p-4 border-t border-[#DDD3C4] bg-white flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="tap-target px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#B38E5D] text-[#3C2415] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#7B4D29]" />
                <span>Imprimir Detalle</span>
              </button>

              <button
                type="button"
                onClick={() => setTestSeleccionado(null)}
                className="px-4 py-2 bg-[#5A3A25] text-white rounded-xl text-xs font-bold hover:bg-[#6E482F]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

