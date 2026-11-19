import React from 'react';
import { CheckCircle2, Check } from 'lucide-react';
import { PreguntaAafpConfig } from '../types/aafp.types';

export interface CriterioCardProps {
  pregunta: PreguntaAafpConfig;
  valorSeleccionado: any; // number | string para single, string[] o (number|string)[] para multiple
  onSeleccionar: (valor: any) => void;
}

export const CriterioCard: React.FC<CriterioCardProps> = ({
  pregunta,
  valorSeleccionado,
  onSeleccionar,
}) => {
  const esMultiple = pregunta.tipo === 'multiple';
  const respondido = esMultiple
    ? Array.isArray(valorSeleccionado) && valorSeleccionado.length > 0
    : valorSeleccionado !== undefined && valorSeleccionado !== null;

  const handleToggleMultiple = (valorOpcion: string | number, esExcluyente?: boolean) => {
    const seleccionadosActuales: (string | number)[] = Array.isArray(valorSeleccionado)
      ? [...valorSeleccionado]
      : [];

    if (esExcluyente) {
      // Si pulsa la opción excluyente ("Nada de lo anterior" o "No")
      if (seleccionadosActuales.includes(valorOpcion)) {
        onSeleccionar([]);
      } else {
        onSeleccionar([valorOpcion]);
      }
      return;
    }

    // Si pulsa una opción normal, desmarcamos cualquier opción excluyente
    const opcionesExcluyentes = pregunta.opciones
      .filter((o) => o.esExcluyente)
      .map((o) => o.valor);

    let nuevos = seleccionadosActuales.filter((v) => !opcionesExcluyentes.includes(v));

    if (nuevos.includes(valorOpcion)) {
      nuevos = nuevos.filter((v) => v !== valorOpcion);
    } else {
      nuevos.push(valorOpcion);
    }

    onSeleccionar(nuevos);
  };

  return (
    <article
      className={`p-4 sm:p-5 bg-white rounded-xl border-2 transition-all shadow-sm ${
        respondido ? 'border-[#8D5B36]' : 'border-[#DDD0BF] hover:border-[#8D5B36]'
      }`}
      aria-labelledby={`titulo-${pregunta.id}`}
    >
      {/* Encabezado del reactivo */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm transition-colors ${
              respondido
                ? 'bg-[#691C32] text-white border border-[#691C32]'
                : 'bg-[#5A3A25] text-[#FAF7F2] border border-[#C8AD8D]'
            }`}
            aria-hidden="true"
          >
            {pregunta.numero}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B4D29] bg-[#EFE8DC] px-2 py-0.5 rounded border border-[#DDD0BF]">
                {pregunta.dimension}
              </span>
              {esMultiple && (
                <span className="text-[11px] font-semibold text-[#8D5B36] italic">
                  (Selección múltiple)
                </span>
              )}
            </div>
            <h2 id={`titulo-${pregunta.id}`} className="text-sm sm:text-base font-bold text-[#2B1D14] leading-snug mt-1">
              {pregunta.numero}. {pregunta.titulo}
            </h2>
            {pregunta.instruccion && (
              <p className="text-xs text-[#5C4331] mt-1 leading-relaxed">
                {pregunta.instruccion}
              </p>
            )}
          </div>
        </div>

        {/* Badge de estado respondido */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {respondido && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-extrabold shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Respondido</span>
            </div>
          )}
        </div>
      </div>

      {/* Opciones de respuesta */}
      <div
        className={`grid grid-cols-1 gap-2.5 mt-3 ${
          pregunta.opciones.length > 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-2'
        }`}
        role={esMultiple ? 'group' : 'radiogroup'}
        aria-labelledby={`titulo-${pregunta.id}`}
      >
        {pregunta.opciones.map((opcion) => {
          const seleccionada = esMultiple
            ? Array.isArray(valorSeleccionado) && valorSeleccionado.includes(opcion.valor)
            : valorSeleccionado === opcion.valor;

          return (
            <button
              key={String(opcion.valor)}
              type="button"
              onClick={() => {
                if (esMultiple) {
                  handleToggleMultiple(opcion.valor, opcion.esExcluyente);
                } else {
                  onSeleccionar(opcion.valor);
                }
              }}
              className={`tap-target text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 relative active:scale-[0.99] cursor-pointer ${
                seleccionada
                  ? 'bg-[#3C2415] text-white border-[#3C2415] shadow-md ring-2 ring-[#3C2415] ring-offset-1'
                  : 'bg-[#FAF7F2] border-[#C4B5A0] text-[#2B1D14] hover:bg-[#EFE8DC] hover:border-[#8D5B36]'
              }`}
              role={esMultiple ? 'checkbox' : 'radio'}
              aria-checked={seleccionada}
            >
              {/* Indicador visual: Radio circular o Checkbox cuadrado */}
              {esMultiple ? (
                <div
                  className={`w-5 h-5 rounded-md border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                    seleccionada
                      ? 'border-white bg-[#691C32] text-white shadow-xs'
                      : 'border-[#7B6553] bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {seleccionada && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                </div>
              ) : (
                <div
                  className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                    seleccionada ? 'border-white bg-[#691C32]' : 'border-[#7B6553] bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {seleccionada && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <span className={`text-sm font-bold block ${seleccionada ? 'text-white' : 'text-[#2B1D14]'}`}>
                  {opcion.etiqueta}
                </span>

                {opcion.descripcion && (
                  <p className={`text-xs mt-1 leading-relaxed ${seleccionada ? 'text-[#E5D5C0]' : 'text-[#5C4331]'}`}>
                    {opcion.descripcion}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </article>
  );
};
