package com.inger.geriatria.braden.domain;

import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;
import com.inger.geriatria.braden.dto.response.PreviewResponseDTO;
import com.inger.geriatria.braden.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class BradenCalculator {

    public static final int PUNTUACION_MINIMA = 6;
    public static final int PUNTUACION_MAXIMA = 23;

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, Integer edad, String observaciones) {
        int puntuacionTotal = 0;
        Map<String, Integer> puntajesPorCriterio = new LinkedHashMap<>();
        Map<String, String> riesgoPorCriterio = new LinkedHashMap<>();

        Map<BradenCriterioEnum, Integer> mapaRespuestas = new LinkedHashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                BradenCriterioEnum.fromCodigo(r.seccion()).ifPresent(criterio ->
                        mapaRespuestas.put(criterio, r.valor())
                );
            }
        }

        for (BradenCriterioEnum criterio : BradenCriterioEnum.values()) {
            int valorOriginal = mapaRespuestas.getOrDefault(criterio, 1);
            int maxCriterio = (criterio == BradenCriterioEnum.ROCE_PELIGRO_LESIONES) ? 3 : 4;
            int puntosCalculados = Math.max(1, Math.min(maxCriterio, valorOriginal));

            puntuacionTotal += puntosCalculados;
            puntajesPorCriterio.put(criterio.name(), puntosCalculados);

            // Subpuntuación según la pauta INGER: 1-2 con riesgo, 3-4 sin riesgo
            if (puntosCalculados <= 2) {
                riesgoPorCriterio.put(criterio.name(), "CON_RIESGO");
            } else {
                riesgoPorCriterio.put(criterio.name(), "SIN_RIESGO");
            }
        }

        boolean esMayorOIgual75 = (edad != null && edad >= 75);

        String nivelRiesgo;
        String interpretacion;
        String descripcion;

        if (puntuacionTotal <= 12) {
            nivelRiesgo = "ALTO_RIESGO";
            interpretacion = String.format("Alto riesgo de desarrollar úlceras por presión (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación total ≤ 12 conforme a la Escala de Braden (versión Comisión Permanente de Enfermería / INGER). " +
                    "Indica alta probabilidad de deterioro de la integridad cutánea. " +
                    "Recomendaciones prioritarias: Programa estricto de cambios posturales cada 2 a 3 horas, uso obligatorio de Superficie Especial para el Manejo de la Presión (SEMP dinámico o viscoelástico), " +
                    "protección en prominencias óseas con apósitos hidrocelulares, control exhaustivo de humedad y optimización del aporte nutricional y proteico.";
        } else if (puntuacionTotal <= 14) {
            nivelRiesgo = "RIESGO_MEDIO";
            interpretacion = String.format("Riesgo medio de desarrollar úlceras por presión (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación total entre 13 y 14 conforme a la Escala de Braden adaptada para población mexicana (INGER). " +
                    "Indica riesgo moderado de ulceración. " +
                    "Recomendaciones: Plan de movilización frecuente y cambios posturales estructurados, inspección diaria exhaustiva de zonas de apoyo (sacro, talones, trocánteres), " +
                    "aplicación de ácidos grasos hiperoxigenados (AGHO), uso de cojín o colchón reductor de presión y vigilancia de la ingesta dietética y de líquidos.";
        } else {
            // Evaluación con corte etario de 75 años
            boolean esRiesgoBajo = esMayorOIgual75
                    ? (puntuacionTotal <= 18)
                    : (puntuacionTotal <= 16);

            if (esRiesgoBajo) {
                nivelRiesgo = "RIESGO_BAJO";
                String rangoEtario = esMayorOIgual75 ? "15-18 puntos en persona ≥ 75 años" : "15-16 puntos en persona < 75 años";
                interpretacion = String.format("Riesgo bajo de desarrollar úlceras por presión (%d/%d puntos - %s)", puntuacionTotal, PUNTUACION_MAXIMA, rangoEtario);
                descripcion = "Puntuación en rango de bajo riesgo conforme a la Guía de Instrumentos de Evaluación Geriátrica Integral del INGER. " +
                        "Recomendaciones: Fomentar la deambulación activa y cambios de postura autónomos, mantener la piel limpia e hidratada evitando fricción, " +
                        "utilizar ropa de cama suave de algodón y reevaluar periódicamente la escala ante cualquier cambio en el estado de salud o movilidad.";
            } else {
                nivelRiesgo = "SIN_RIESGO";
                String rangoEtario = esMayorOIgual75 ? "> 18 puntos en persona ≥ 75 años" : "> 16 puntos en persona < 75 años";
                interpretacion = String.format("Sin riesgo evidente de desarrollar úlceras por presión (%d/%d puntos - %s)", puntuacionTotal, PUNTUACION_MAXIMA, rangoEtario);
                descripcion = "Puntuación superior a los umbrales de riesgo clínico conforme a los criterios del INGER. " +
                        "El paciente mantiene buena percepción sensorial, adecuada movilidad y nutrición. Se recomienda mantener medidas habituales de higiene, hidratación tópica y estilo de vida activo.";
            }
        }

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                puntuacionTotal,
                nivelRiesgo,
                puntajesPorCriterio,
                riesgoPorCriterio,
                edad,
                observaciones
        );

        return new PreviewResponseDTO(resultado, interpretacion, descripcion);
    }
}

