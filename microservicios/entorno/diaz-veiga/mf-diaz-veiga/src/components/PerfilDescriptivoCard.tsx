import React from 'react';
import { Info, HeartHandshake, Calendar, ShieldCheck, Smile } from 'lucide-react';

export interface RedEstructurada {
  nombre: string;
  frecuencia: string;
  apoyo: string;
  satisfaccion: string;
}

const limpiarEtiqueta = (val?: string): string => {
  if (!val || val === 'No aplica' || val === 'Sin registro') return '';
  return val.replace(/^[0-9a-zA-Z]:\s*/, '').trim();
};

export const extraerRedesEstructuradas = (
  clasificacionPorItem?: Record<string, string>,
  descripcionOriginal?: string
): RedEstructurada[] => {
  const redes: RedEstructurada[] = [];

  if (clasificacionPorItem) {
    // 1. Cónyuge
    if (clasificacionPorItem['P1'] === 'Casado/a') {
      const f = limpiarEtiqueta(clasificacionPorItem['P5']);
      const a = limpiarEtiqueta(clasificacionPorItem['P6']);
      const s = limpiarEtiqueta(clasificacionPorItem['P7']);
      if (f || a || s) {
        redes.push({
          nombre: 'Cónyuge',
          frecuencia: f || 'No especificada',
          apoyo: a || 'No especificado',
          satisfaccion: s || 'No especificada',
        });
      }
    }

    // 2. Hijos
    if (clasificacionPorItem['P2'] === 'Sí') {
      const f = limpiarEtiqueta(clasificacionPorItem['P8']);
      const a = limpiarEtiqueta(clasificacionPorItem['P9']);
      const s = limpiarEtiqueta(clasificacionPorItem['P10']);
      if (f || a || s) {
        redes.push({
          nombre: 'Hijos',
          frecuencia: f || 'No especificada',
          apoyo: a || 'No especificado',
          satisfaccion: s || 'No especificada',
        });
      }
    }

    // 3. Familiares próximos
    if (clasificacionPorItem['P3'] === 'Sí') {
      const f = limpiarEtiqueta(clasificacionPorItem['P11']);
      const a = limpiarEtiqueta(clasificacionPorItem['P12']);
      const s = limpiarEtiqueta(clasificacionPorItem['P13']);
      if (f || a || s) {
        redes.push({
          nombre: 'Familiares próximos',
          frecuencia: f || 'No especificada',
          apoyo: a || 'No especificado',
          satisfaccion: s || 'No especificada',
        });
      }
    }

    // 4. Amigos
    if (clasificacionPorItem['P4'] === 'Sí') {
      const f = limpiarEtiqueta(clasificacionPorItem['P14']);
      const a = limpiarEtiqueta(clasificacionPorItem['P15']);
      const s = limpiarEtiqueta(clasificacionPorItem['P16']);
      if (f || a || s) {
        redes.push({
          nombre: 'Amigos',
          frecuencia: f || 'No especificada',
          apoyo: a || 'No especificado',
          satisfaccion: s || 'No especificada',
        });
      }
    }
  }

  // Fallback: parsear descripcionOriginal si clasificacionPorItem no aportó redes
  if (redes.length === 0 && descripcionOriginal && descripcionOriginal.includes('(')) {
    const regex = /([^;:\.]+?)\s*\((?:Frecuencia:\s*([^;]+?);\s*)?(?:Apoyo:\s*([^;]+?);\s*)?(?:Satisfacción:\s*([^)]+?))\)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(descripcionOriginal)) !== null) {
      const rawNombre = match[1].replace(/.*reportadas:\s*/, '').trim();
      if (rawNombre) {
        redes.push({
          nombre: rawNombre,
          frecuencia: limpiarEtiqueta(match[2]) || 'No especificada',
          apoyo: limpiarEtiqueta(match[3]) || 'No especificado',
          satisfaccion: limpiarEtiqueta(match[4]) || 'No especificada',
        });
      }
    }
  }

  return redes;
};

export interface PerfilDescriptivoCardProps {
  interpretacion?: string;
  descripcionOriginal?: string;
  clasificacionPorItem?: Record<string, string>;
}

export const PerfilDescriptivoCard: React.FC<PerfilDescriptivoCardProps> = ({
  interpretacion,
  descripcionOriginal,
  clasificacionPorItem,
}) => {
  const redes = extraerRedesEstructuradas(clasificacionPorItem, descripcionOriginal);

  return (
    <div className="mt-3 pt-3 border-t border-[#C4B5A0]/60 space-y-3">
      {interpretacion && (
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6D411F]">
            {interpretacion}
          </h4>
        </div>
      )}

      {redes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {redes.map((red) => (
            <div
              key={red.nombre}
              className="bg-white/95 border border-[#C4B5A0] rounded-xl p-3 shadow-2xs flex flex-col justify-between gap-2.5 transition-all"
            >
              <div className="flex items-center justify-between border-b border-[#DDD3C4] pb-1.5">
                <span className="font-extrabold text-sm text-[#2B1D14] flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-[#8D5B36] shrink-0" aria-hidden="true" />
                  {red.nombre}
                </span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#FAF7F2] text-[#6D411F] border border-[#DDD0BF]">
                  Red activa
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[#5C4331] font-semibold text-[11px] flex items-center gap-1 shrink-0">
                    <Calendar className="w-3 h-3 text-[#8D5B36]" aria-hidden="true" />
                    Frecuencia:
                  </span>
                  <span className="font-bold text-[#2B1D14] text-right text-[11px] leading-tight">
                    {red.frecuencia}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <span className="text-[#5C4331] font-semibold text-[11px] flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3 h-3 text-[#8D5B36]" aria-hidden="true" />
                    Tipo de apoyo:
                  </span>
                  <span className="font-bold text-[#2B1D14] text-right text-[11px] leading-tight">
                    {red.apoyo}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F2ECE3]">
                  <span className="text-[#5C4331] font-semibold text-[11px] flex items-center gap-1 shrink-0">
                    <Smile className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                    Satisfacción:
                  </span>
                  <span className="font-bold text-[#166534] bg-[#F0FDF4] px-2 py-0.5 rounded text-[11px] border border-[#86EFAC]">
                    {red.satisfaccion}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs sm:text-sm text-[#3C2415] italic bg-white/60 p-3 rounded-lg border border-[#DDD3C4]">
          {descripcionOriginal || 'La persona mayor no reporta vínculos activos con cónyuge, hijos, familiares próximos ni amigos al momento del inventario.'}
        </p>
      )}

      <p className="text-[11px] text-[#5C4331] leading-relaxed pt-1.5 border-t border-[#C4B5A0]/40 flex items-start gap-1.5">
        <Info className="w-3.5 h-3.5 text-[#6D411F] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Este inventario identifica elementos descriptivos sobre qué personas son próximas, qué tipo de apoyo proporcionan y el grado de satisfacción recibido (Guía INGER · Anexo 24).
        </span>
      </p>
    </div>
  );
};

