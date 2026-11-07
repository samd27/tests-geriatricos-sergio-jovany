import React, { useState } from 'react';
import { TipoAntropometria } from '../types/mna.types';
import { Scale, Ruler, CheckCircle2, MessageSquare, Info } from 'lucide-react';

interface AntropometriaSectionProps {
  tipoF: TipoAntropometria;
  pesoKg?: number;
  tallaM?: number;
  circunferenciaPantorrillaCm?: number;
  puntajeF?: number;
  imcCalculado?: number;
  notaF?: string;
  pesoOriginalMock?: number;
  tallaOriginalMock?: number;
  onTipoFChange: (tipo: TipoAntropometria) => void;
  onPesoChange: (peso?: number) => void;
  onTallaChange: (talla?: number) => void;
  onCircunferenciaChange: (cm?: number) => void;
  onNotaFChange: (nota: string) => void;
}

export const AntropometriaSection: React.FC<AntropometriaSectionProps> = ({
  tipoF,
  pesoKg,
  tallaM,
  circunferenciaPantorrillaCm,
  puntajeF,
  imcCalculado,
  notaF = '',
  pesoOriginalMock,
  tallaOriginalMock,
  onTipoFChange,
  onPesoChange,
  onTallaChange,
  onCircunferenciaChange,
  onNotaFChange,
}) => {
  const [mostrarNota, setMostrarNota] = useState(Boolean(notaF && notaF.trim().length > 0));
  const respondido = puntajeF !== undefined;

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido
          ? 'border-[#8D5B36]'
          : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby="titulo-seccion-f"
    >
      {/* Encabezado del apartado F */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              respondido
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            F
          </div>
          <div>
            <h2 id="titulo-seccion-f" className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug">
              Medición Antropométrica (F1 o F2)
            </h2>
            <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
              Si es posible calcular el IMC utilice el apartado F1. Si no es posible medir peso o talla del paciente, utilice la circunferencia de pantorrilla F2.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {respondido ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{puntajeF} pt{puntajeF !== 1 ? 's' : ''}</span>
            </div>
          ) : (
            <div className="px-2.5 py-1 rounded-lg bg-[#EDE6DC] border border-[#DDD3C4] text-[#5C4331] text-xs font-bold">
              Pendiente
            </div>
          )}

          <button
            type="button"
            onClick={() => setMostrarNota(!mostrarNota)}
            title="Agregar observación clínica para antropometría"
            aria-label="Agregar observación clínica"
            aria-expanded={mostrarNota}
            aria-controls="nota-apartado-f"
            className={`tap-target px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              mostrarNota || (notaF && notaF.trim().length > 0)
                ? 'bg-[#FDFBF7] border-2 border-[#8D5B36] text-[#691C32] shadow-xs'
                : 'bg-[#EFE8DC] border border-[#C4B5A0] text-[#5C4331] hover:bg-[#DFD5C4]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Observación</span>
          </button>
        </div>
      </div>

      {/* Selector de Modo F1 vs F2 */}
      <div className="flex flex-col sm:flex-row p-1.5 bg-[#EDE6DC] rounded-xl border border-[#DDD3C4] max-w-lg mb-4 gap-1.5" role="tablist">
        <button
          type="button"
          onClick={() => onTipoFChange('F1_IMC')}
          className={`flex-1 tap-target py-2 px-3 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            tipoF === 'F1_IMC'
              ? 'bg-[#3C2415] text-white shadow-sm ring-1 ring-[#3C2415]'
              : 'text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#DFD5C4]/60'
          }`}
          role="tab"
          aria-selected={tipoF === 'F1_IMC'}
        >
          <Scale className="w-4 h-4" />
          <span>F1: Cálculo de IMC (Peso y Talla)</span>
        </button>

        <button
          type="button"
          onClick={() => onTipoFChange('F2_PANTORRILLA')}
          className={`flex-1 tap-target py-2 px-3 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            tipoF === 'F2_PANTORRILLA'
              ? 'bg-[#3C2415] text-white shadow-sm ring-1 ring-[#3C2415]'
              : 'text-[#5C4331] hover:text-[#2B1D14] hover:bg-[#DFD5C4]/60'
          }`}
          role="tab"
          aria-selected={tipoF === 'F2_PANTORRILLA'}
        >
          <Ruler className="w-4 h-4" />
          <span>F2: Circunferencia Pantorrilla</span>
        </button>
      </div>

      {/* Panel F1: IMC */}
      {tipoF === 'F1_IMC' ? (
        <div className="space-y-4 bg-[#FAF7F2] p-4 rounded-xl border-2 border-[#DDD0BF]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="input-peso" className="block text-xs font-bold uppercase tracking-wider text-[#5C4331] mb-1">
                Peso corporal (kg) <span className="text-[#691C32]">*</span>
              </label>
              <div className="relative">
                <input
                  id="input-peso"
                  type="number"
                  step="0.1"
                  min="20"
                  max="250"
                  value={pesoKg !== undefined ? pesoKg : ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? undefined : parseFloat(e.target.value);
                    onPesoChange(val);
                  }}
                  placeholder="Ej. 65.5"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DDD0BF] bg-white text-[#2B1D14] font-bold text-base focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all placeholder-[#8C7A6B]"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#7B4D29]">
                  kg
                </span>
              </div>
              {pesoOriginalMock !== undefined && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  {pesoKg === pesoOriginalMock ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#E8E1D5] text-[#4A3222] border border-[#D5C9B8]">
                      ✓ Precargado del expediente ({pesoOriginalMock} kg)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                      ✎ Modificado en consulta (Expediente: {pesoOriginalMock} kg)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="input-talla" className="block text-xs font-bold uppercase tracking-wider text-[#5C4331] mb-1">
                Talla / Estatura (m) <span className="text-[#691C32]">*</span>
              </label>
              <div className="relative">
                <input
                  id="input-talla"
                  type="number"
                  step="0.01"
                  min="0.80"
                  max="2.30"
                  value={tallaM !== undefined ? tallaM : ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? undefined : parseFloat(e.target.value);
                    onTallaChange(val);
                  }}
                  placeholder="Ej. 1.62"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DDD0BF] bg-white text-[#2B1D14] font-bold text-base focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all placeholder-[#8C7A6B]"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#7B4D29]">
                  metros
                </span>
              </div>
              {tallaOriginalMock !== undefined && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  {tallaM === tallaOriginalMock ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#E8E1D5] text-[#4A3222] border border-[#D5C9B8]">
                      ✓ Precargado del expediente ({tallaOriginalMock} m)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                      ✎ Modificado en consulta (Expediente: {tallaOriginalMock} m)
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Resultado del IMC calculado y estratificación clínica */}
          {imcCalculado !== undefined ? (
            <div className="bg-white p-3.5 rounded-xl border-2 border-[#DDD0BF]">
              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                <span className="text-xs font-bold text-[#5C4331] uppercase tracking-wider">
                  Índice de Masa Corporal Calculado:
                </span>
                <span className="text-lg font-black text-[#2B1D14] tabular-nums">
                  {imcCalculado.toFixed(2)} <span className="text-xs font-normal text-[#5C4331]">kg/m²</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: 'c1', label: '< 19', puntos: 0, activo: imcCalculado < 19.0 },
                  { key: 'c2', label: '19 a < 21', puntos: 1, activo: imcCalculado >= 19.0 && imcCalculado < 21.0 },
                  { key: 'c3', label: '21 a < 23', puntos: 2, activo: imcCalculado >= 21.0 && imcCalculado < 23.0 },
                  { key: 'c4', label: '≥ 23', puntos: 3, activo: imcCalculado >= 23.0 },
                ].map((tier) => (
                  <div
                    key={tier.key}
                    className={`p-2.5 rounded-lg border-2 text-center transition-all ${
                      tier.activo
                        ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                        : 'bg-[#FAF7F2] border-[#DDD0BF] text-[#5C4331]'
                    }`}
                  >
                    <div className="text-xs font-bold">{tier.label}</div>
                    <div className={`text-xs font-extrabold mt-0.5 ${tier.activo ? 'text-[#FAF7F2]' : 'text-[#7B4D29]'}`}>
                      {tier.puntos} pt{tier.puntos !== 1 ? 's' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-[#EDE6DC] border border-[#DDD3C4] text-xs text-[#5C4331] font-medium">
              <Info className="w-4 h-4 text-[#7B4D29] shrink-0" />
              <span>Ingrese el peso corporal en kg y la estatura en metros para calcular el IMC automáticamente.</span>
            </div>
          )}
        </div>
      ) : (
        /* Panel F2: Circunferencia de Pantorrilla */
        <div className="space-y-4 bg-[#FAF7F2] p-4 rounded-xl border-2 border-[#DDD0BF]">
          <div>
            <label htmlFor="input-pantorrilla" className="block text-xs font-bold uppercase tracking-wider text-[#5C4331] mb-1">
              Circunferencia de pantorrilla (cm) <span className="text-[#691C32]">*</span>
            </label>
            <div className="relative max-w-xs">
              <input
                id="input-pantorrilla"
                type="number"
                step="0.1"
                min="10"
                max="70"
                value={circunferenciaPantorrillaCm !== undefined ? circunferenciaPantorrillaCm : ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? undefined : parseFloat(e.target.value);
                  onCircunferenciaChange(val);
                }}
                placeholder="Ej. 32.5"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DDD0BF] bg-white text-[#2B1D14] font-bold text-base focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all placeholder-[#8C7A6B]"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#7B4D29]">
                cm
              </span>
            </div>
          </div>

          {/* Estratificación clínica de F2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                key: 'p1',
                label: 'Circunferencia < 31 cm',
                puntos: 0,
                activo: circunferenciaPantorrillaCm !== undefined && circunferenciaPantorrillaCm < 31.0,
              },
              {
                key: 'p2',
                label: 'Circunferencia ≥ 31 cm',
                puntos: 3,
                activo: circunferenciaPantorrillaCm !== undefined && circunferenciaPantorrillaCm >= 31.0,
              },
            ].map((tier) => (
              <div
                key={tier.key}
                className={`p-3 rounded-xl border-2 transition-all flex items-center justify-between ${
                  tier.activo
                    ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                    : 'bg-white border-[#DDD0BF] text-[#5C4331]'
                }`}
              >
                <span className={`text-sm font-bold ${tier.activo ? 'text-white' : 'text-[#2B1D14]'}`}>
                  {tier.label}
                </span>
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded border ${
                    tier.activo
                      ? 'bg-[#5A3A25] text-[#FAF7F2] border-[#C8AD8D]'
                      : 'bg-[#EFE8DC] text-[#7B4D29] border-[#CBBCA7]'
                  }`}
                >
                  {tier.puntos} puntos
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Campo Desplegable de Observaciones Clínicas para F */}
      {mostrarNota && (
        <div className="mt-3 pt-3 border-t border-[#DDD0BF] animate-fadeIn">
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="nota-apartado-f" className="block text-xs font-bold text-[#5C4331]">
              Observaciones clínicas para el apartado F (máx. 255 caracteres):
            </label>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                (notaF?.length || 0) >= 240 ? 'text-[#B91C1C] font-bold' : 'text-[#8C7A6B]'
              }`}
            >
              {notaF?.length || 0}/255
            </span>
          </div>
          <input
            id="nota-apartado-f"
            type="text"
            value={notaF}
            onChange={(e) => onNotaFChange(e.target.value.slice(0, 255))}
            placeholder="Anotaciones antropométricas (ej. edema de miembros inferiores, amputación, escoliosis...)"
            className="w-full px-3 py-2 text-base border-2 border-[#DDD0BF] rounded-lg bg-[#FAF7F2] text-[#2B1D14] placeholder-[#8C7A6B] focus:border-[#691C32] focus:ring-1 focus:ring-[#691C32] outline-none transition-all"
            maxLength={255}
          />
        </div>
      )}
    </article>
  );
};
