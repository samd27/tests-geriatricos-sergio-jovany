import React, { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Calendar, ExternalLink } from 'lucide-react';

export interface FranjaClinica {
  min: number;
  max: number;
  etiqueta: string;
  rangoTexto: string;
  colorFondo: string;
  colorTexto: string;
  colorPunto: string;
  colorBordePunto: string;
}

export interface PuntoEvolucion {
  idTest: number;
  numeroEvaluacion?: number;
  folio?: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  categoriaKey: string;
  categoriaTexto: string;
}

export interface EvolucionChartProps {
  puntos: PuntoEvolucion[];
  titulo?: string;
  minPuntos?: number;
  maxPuntos?: number;
  unidadPuntos?: string;
  /**
   * Si es true, subir de puntaje se interpreta como mejoría clínica (ej. MNA, Braden, Norton).
   * Si es false, bajar de puntaje se interpreta como mejoría (ej. GDS-15, CESD-7, FRAIL).
   */
  mayorPuntajeEsMejor?: boolean;
  franjas?: FranjaClinica[];
  umbralesCorte?: number[];
  cargandoDetalle?: boolean;
  onSelectTest?: (idTest: number) => void;
}

const FRANJAS_MNA_DEFAULT: FranjaClinica[] = [
  {
    min: 12,
    max: 14,
    etiqueta: 'Normal',
    rangoTexto: '12-14 pts',
    colorFondo: '#ECFDF3',
    colorTexto: '#166534',
    colorPunto: '#166534',
    colorBordePunto: '#BBF7D0',
  },
  {
    min: 8,
    max: 11.99,
    etiqueta: 'Riesgo de desnutrición',
    rangoTexto: '8-11 pts',
    colorFondo: '#FFFBEB',
    colorTexto: '#92400E',
    colorPunto: '#B45309',
    colorBordePunto: '#FDE68A',
  },
  {
    min: 0,
    max: 7.99,
    etiqueta: 'Desnutrición',
    rangoTexto: '0-7 pts',
    colorFondo: '#FEF2F2',
    colorTexto: '#991B1B',
    colorPunto: '#991B1B',
    colorBordePunto: '#FECACA',
  },
];

const formatearFechaCorta = (fechaIso: string): string => {
  if (!fechaIso) return '';
  const partes = fechaIso.split('T')[0].split('-');
  if (partes.length !== 3) return fechaIso;
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const mesIdx = parseInt(partes[1], 10) - 1;
  const dia = partes[2];
  const mes = meses[mesIdx] || partes[1];
  const anioCorto = partes[0].slice(-2);
  return `${dia} ${mes} '${anioCorto}`;
};

export const EvolucionChart: React.FC<EvolucionChartProps> = ({
  puntos,
  titulo = 'Evolución del Puntaje Nutricional (MNA®-SF)',
  minPuntos = 0,
  maxPuntos = 14,
  unidadPuntos = 'pts',
  mayorPuntajeEsMejor = true,
  franjas = FRANJAS_MNA_DEFAULT,
  umbralesCorte = [8, 12],
  cargandoDetalle = false,
  onSelectTest,
}) => {
  // Ordenar cronológicamente de más antiguo a más reciente (izquierda a derecha)
  const serieOrdenada = useMemo(() => {
    return [...puntos].sort((a, b) => {
      if (
        a.numeroEvaluacion !== undefined &&
        b.numeroEvaluacion !== undefined &&
        a.numeroEvaluacion !== b.numeroEvaluacion
      ) {
        return a.numeroEvaluacion - b.numeroEvaluacion;
      }
      const cmpFecha = (a.fechaCreacion || '').localeCompare(b.fechaCreacion || '');
      if (cmpFecha !== 0) return cmpFecha;
      return a.idTest - b.idTest;
    });
  }, [puntos]);

  const [indiceActivo, setIndiceActivo] = useState<number | null>(null);
  const [indiceFocoTeclado, setIndiceFocoTeclado] = useState<number | null>(null);

  if (serieOrdenada.length === 0) {
    return null;
  }

  const indiceInspeccion =
    indiceActivo !== null && indiceActivo < serieOrdenada.length
      ? indiceActivo
      : serieOrdenada.length - 1;
  const puntoActual = serieOrdenada[indiceInspeccion];
  const puntoPrevio = indiceInspeccion > 0 ? serieOrdenada[indiceInspeccion - 1] : null;

  const ultimo = serieOrdenada[serieOrdenada.length - 1];
  const penultimo = serieOrdenada.length >= 2 ? serieOrdenada[serieOrdenada.length - 2] : null;
  const deltaReciente = penultimo ? ultimo.puntuacionTotal - penultimo.puntuacionTotal : null;

  const obtenerEstiloTendencia = (delta: number) => {
    if (delta === 0) {
      return {
        clase: 'bg-[#EDE6DC] text-[#3C2415] border-[#C9BBA7]',
        icono: Minus,
        etiqueta: 'Sin cambio (0 pts)',
      };
    }
    const esMejoria = mayorPuntajeEsMejor ? delta > 0 : delta < 0;
    const signo = delta > 0 ? `+${delta}` : `${delta}`;
    if (esMejoria) {
      return {
        clase: 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
        icono: delta > 0 ? TrendingUp : TrendingDown,
        etiqueta: `${signo} ${unidadPuntos} (Mejoría)`,
      };
    }
    return {
      clase: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
      icono: delta > 0 ? TrendingUp : TrendingDown,
      etiqueta: `${signo} ${unidadPuntos} (Descenso)`,
    };
  };

  const resolverColorPunto = (puntaje: number) => {
    const franja = franjas.find((f) => puntaje >= f.min && puntaje <= f.max);
    return {
      fill: franja?.colorPunto || '#3C2415',
      text: franja?.colorTexto || '#2B1D14',
    };
  };

  // Geometría del SVG sin etiquetas duplicadas a la derecha, legible en móvil con scroll horizontal
  const alturaSvg = 232;
  const padTop = 26;
  const padBottom = 46;
  const padLeft = 40;
  const padRight = 24;
  const anchoPasoMinimo = 88;
  const anchoBase = 720;
  const anchoSvg = Math.max(
    anchoBase,
    padLeft + padRight + Math.max(1, serieOrdenada.length - 1) * anchoPasoMinimo + 56
  );

  const areaAncho = anchoSvg - padLeft - padRight;
  const areaAlto = alturaSvg - padTop - padBottom;
  const rangoPuntos = Math.max(1, maxPuntos - minPuntos);

  const obtenerY = (valor: number): number => {
    const valorAcotado = Math.max(minPuntos, Math.min(maxPuntos, valor));
    const proporcion = (valorAcotado - minPuntos) / rangoPuntos;
    return padTop + areaAlto * (1 - proporcion);
  };

  const obtenerX = (idx: number): number => {
    if (serieOrdenada.length === 1) {
      return padLeft + areaAncho / 2;
    }
    const margenInternoX = 32;
    const anchoUtil = Math.max(40, areaAncho - margenInternoX * 2);
    return padLeft + margenInternoX + (idx / (serieOrdenada.length - 1)) * anchoUtil;
  };

  const coordenadas = serieOrdenada.map((item, idx) => ({
    item,
    idx,
    x: obtenerX(idx),
    y: obtenerY(item.puntuacionTotal),
  }));

  const rutaLinea =
    coordenadas.length > 1
      ? coordenadas.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
      : '';

  const marcasEjeY = Array.from(new Set([minPuntos, ...umbralesCorte, maxPuntos])).sort((a, b) => a - b);

  const puntajeMinHist = Math.min(...serieOrdenada.map((p) => p.puntuacionTotal));
  const puntajeMaxHist = Math.max(...serieOrdenada.map((p) => p.puntuacionTotal));

  return (
    <section
      aria-label={titulo}
      className="bg-[#FAF7F2] rounded-xl border-2 border-[#D5C9B8] mb-6 shadow-sm overflow-hidden"
    >
      {/* 1. Cabecera: título clínico + indicador único de tendencia */}
      <div className="px-4 sm:px-5 pt-4 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#2B1D14] tracking-tight">
            {titulo}
          </h2>
          <p className="text-xs text-[#5C4331] mt-0.5 tabular-nums">
            {serieOrdenada.length === 1
              ? 'Valoración basal registrada. Al guardar una segunda evaluación se trazará la trayectoria.'
              : `${serieOrdenada.length} evaluaciones cronológicas · Rango observado: ${puntajeMinHist} a ${puntajeMaxHist} ${unidadPuntos}`}
          </p>
        </div>

        {deltaReciente !== null && penultimo && (
          (() => {
            const tendencia = obtenerEstiloTendencia(deltaReciente);
            const IconoTendencia = tendencia.icono;
            const numPrev = penultimo.numeroEvaluacion ?? penultimo.idTest;
            return (
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1.5 rounded-md border shrink-0 self-start sm:self-center ${tendencia.clase}`}
                title={`Diferencia entre la última evaluación y Test #${numPrev}`}
              >
                <IconoTendencia className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tendencia.etiqueta}</span>
                <span className="font-semibold opacity-85">vs. Test #{numPrev}</span>
              </div>
            );
          })()
        )}
      </div>

      {/* Leyenda única de franjas clínicas */}
      {franjas.length > 0 && (
        <div className="px-4 sm:px-5 pb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C4331]">
          {franjas.map((franja) => (
            <div key={franja.etiqueta} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block border"
                style={{ backgroundColor: franja.colorPunto, borderColor: franja.colorPunto }}
                aria-hidden="true"
              />
              <span className="font-bold text-[#2B1D14]">{franja.etiqueta}</span>
              <span className="tabular-nums">({franja.rangoTexto})</span>
            </div>
          ))}
        </div>
      )}

      {/* 2. Superficie de gráfica integrada sin tarjeta anidada */}
      <div className="bg-white border-y border-[#DDD0BF] px-2 sm:px-4 py-3 overflow-x-auto">
        <div style={{ minWidth: `${Math.max(560, serieOrdenada.length > 6 ? anchoSvg : 560)}px` }}>
          <svg
            viewBox={`0 0 ${anchoSvg} ${alturaSvg}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Gráfica de evolución con ${serieOrdenada.length} evaluaciones registradas`}
          >
            {/* Franjas horizontales limpias sin degradado superpuesto */}
            {franjas.map((franja, i) => {
              const techoReal = i === 0 ? maxPuntos : franjas[i - 1].min;
              const pisoReal = i === franjas.length - 1 ? minPuntos : franja.min;
              const yTop = obtenerY(techoReal);
              const yBot = obtenerY(pisoReal);
              const altoFranja = Math.max(0, yBot - yTop);

              return (
                <rect
                  key={franja.etiqueta}
                  x={padLeft}
                  y={yTop}
                  width={areaAncho}
                  height={altoFranja}
                  fill={franja.colorFondo}
                  opacity="0.85"
                />
              );
            })}

            {/* Marco del área de trazado */}
            <rect
              x={padLeft}
              y={padTop}
              width={areaAncho}
              height={areaAlto}
              fill="none"
              stroke="#DDD0BF"
              strokeWidth="1"
            />

            {/* Líneas de corte y eje Y */}
            {marcasEjeY.map((marca) => {
              const y = obtenerY(marca);
              const esUmbral = umbralesCorte.includes(marca);
              return (
                <g key={marca}>
                  {marca !== minPuntos && marca !== maxPuntos && (
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={padLeft + areaAncho}
                      y2={y}
                      stroke={esUmbral ? '#9C7A4C' : '#DDD0BF'}
                      strokeWidth={esUmbral ? '1.25' : '1'}
                      strokeDasharray={esUmbral ? '5 4' : undefined}
                    />
                  )}
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#5C4331"
                    fontSize="11.5"
                    fontWeight="700"
                  >
                    {marca}
                  </text>
                </g>
              );
            })}

            {/* Línea conectora principal de evolución */}
            {coordenadas.length > 1 && (
              <path
                d={rutaLinea}
                fill="none"
                stroke="#3C2415"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Guía vertical del nodo inspeccionado */}
            {coordenadas[indiceInspeccion] && (
              <line
                x1={coordenadas[indiceInspeccion].x}
                y1={padTop}
                x2={coordenadas[indiceInspeccion].x}
                y2={padTop + areaAlto}
                stroke="#7B4D29"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.6"
              />
            )}

            {/* Nodos interactivos accesibles por ratón, tacto y teclado */}
            {coordenadas.map(({ item, idx, x, y }) => {
              const colores = resolverColorPunto(item.puntuacionTotal);
              const esActivo = idx === indiceInspeccion;
              const tieneFoco = idx === indiceFocoTeclado;
              const numEval = item.numeroEvaluacion ?? item.idTest;
              const etiquetaEjeX = `T#${numEval}`;
              const fechaCorta = formatearFechaCorta(item.fechaCreacion);
              const etiquetaDebajo = item.puntuacionTotal >= maxPuntos - 1;
              const yEtiquetaPuntaje = etiquetaDebajo ? y + 21 : y - 13;

              return (
                <g
                  key={item.idTest}
                  role={onSelectTest ? 'button' : undefined}
                  tabIndex={0}
                  aria-label={`Test número ${numEval}, fecha ${item.fechaCreacion}, puntaje ${item.puntuacionTotal} de ${maxPuntos} ${unidadPuntos}, ${item.categoriaTexto}`}
                  onMouseEnter={() => setIndiceActivo(idx)}
                  onFocus={() => {
                    setIndiceActivo(idx);
                    setIndiceFocoTeclado(idx);
                  }}
                  onBlur={() => setIndiceFocoTeclado(null)}
                  onClick={() => {
                    setIndiceActivo(idx);
                    if (onSelectTest && !cargandoDetalle) onSelectTest(item.idTest);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIndiceActivo(idx);
                      if (onSelectTest && !cargandoDetalle) onSelectTest(item.idTest);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {/* Área táctil amplia */}
                  <circle cx={x} cy={y} r="22" fill="transparent" />

                  {/* Anillo de foco de teclado diferenciado */}
                  {tieneFoco && (
                    <circle
                      cx={x}
                      cy={y}
                      r="13.5"
                      fill="none"
                      stroke="#691C32"
                      strokeWidth="2.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Halo de selección activa */}
                  {esActivo && (
                    <circle
                      cx={x}
                      cy={y}
                      r="10"
                      fill="none"
                      stroke="#3C2415"
                      strokeWidth="1.75"
                      opacity="0.85"
                    />
                  )}

                  {/* Nodo de evaluación */}
                  <circle
                    cx={x}
                    cy={y}
                    r={esActivo ? '6.5' : '5.5'}
                    fill={colores.fill}
                    stroke="#FFFFFF"
                    strokeWidth="2.25"
                  />

                  {/* Etiqueta de puntaje */}
                  <g>
                    <rect
                      x={x - 15}
                      y={yEtiquetaPuntaje - 11}
                      width="30"
                      height="15"
                      rx="4"
                      fill="#FAF7F2"
                      stroke={esActivo ? '#3C2415' : '#C9BBA7'}
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={yEtiquetaPuntaje}
                      textAnchor="middle"
                      fill="#2B1D14"
                      fontSize="11"
                      fontWeight="800"
                    >
                      {item.puntuacionTotal}
                    </text>
                  </g>

                  {/* Eje X: identificador y fecha */}
                  <text
                    x={x}
                    y={padTop + areaAlto + 18}
                    textAnchor="middle"
                    fill={esActivo ? '#2B1D14' : '#3C2415'}
                    fontSize="11"
                    fontWeight={esActivo ? '800' : '700'}
                  >
                    {etiquetaEjeX}
                  </text>
                  <text
                    x={x}
                    y={padTop + areaAlto + 33}
                    textAnchor="middle"
                    fill="#5C4331"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {fechaCorta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 3. Pie integrado de inspección del punto activo */}
      {puntoActual && (
        <div className="bg-[#EDE6DC]/65 px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-extrabold text-[#2B1D14] bg-white px-2 py-0.5 rounded-md border border-[#C9BBA7]">
              Test #{puntoActual.numeroEvaluacion ?? puntoActual.idTest}
            </span>
            {puntoActual.folio && (
              <span className="font-mono font-bold text-[#3C2415]">{puntoActual.folio}</span>
            )}
            <span className="inline-flex items-center gap-1 text-[#5C4331] font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#7B4D29]" aria-hidden="true" />
              {puntoActual.fechaCreacion}
            </span>
            <span className="text-[#5C4331]" aria-hidden="true">·</span>
            <span className="font-extrabold text-[#2B1D14] tabular-nums">
              {puntoActual.puntuacionTotal} / {maxPuntos} {unidadPuntos} ({puntoActual.categoriaTexto})
            </span>
            {puntoPrevio && (
              <span className="text-[#5C4331] font-semibold tabular-nums">
                ({puntoActual.puntuacionTotal - puntoPrevio.puntuacionTotal > 0 ? '+' : ''}
                {puntoActual.puntuacionTotal - puntoPrevio.puntuacionTotal} {unidadPuntos} vs. Test #
                {puntoPrevio.numeroEvaluacion ?? puntoPrevio.idTest})
              </span>
            )}
          </div>

          {onSelectTest && (
            <button
              type="button"
              disabled={cargandoDetalle}
              onClick={() => onSelectTest(puntoActual.idTest)}
              className="tap-target inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-white text-[#3C2415] border border-[#B38E5D] font-bold text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-60"
            >
              <span>{cargandoDetalle ? 'Abriendo...' : 'Ver detalle'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#7B4D29]" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};
