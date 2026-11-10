package com.inger.geriatria.norton.domain;

import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import com.inger.geriatria.norton.dto.response.PreviewResponseDTO;
import com.inger.geriatria.norton.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class NortonCalculator {

    public static final int PUNTUACION_MINIMA = 5;
    public static final int PUNTUACION_MAXIMA = 20;

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, Integer edad, String observaciones) {
        int puntuacionTotal = 0;
        Map<String, Integer> puntajesPorCriterio = new LinkedHashMap<>();
        Map<String, String> riesgoPorCriterio = new LinkedHashMap<>();

        Map<NortonCriterioEnum, Integer> mapaRespuestas = new LinkedHashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                NortonCriterioEnum.fromCodigo(r.seccion()).ifPresent(criterio ->
                        mapaRespuestas.put(criterio, r.valor())
                );
            }
        }

        for (NortonCriterioEnum criterio : NortonCriterioEnum.values()) {
            int valorOriginal = mapaRespuestas.getOrDefault(criterio, 1);
            int puntosCalculados = Math.max(1, Math.min(4, valorOriginal));

            puntuacionTotal += puntosCalculados;
            puntajesPorCriterio.put(criterio.name(), puntosCalculados);

            // Subpuntuación según la pauta clínica INGER: 1-2 con riesgo, 3-4 sin riesgo evidente
            if (puntosCalculados <= 2) {
                riesgoPorCriterio.put(criterio.name(), "CON_RIESGO");
            } else {
                riesgoPorCriterio.put(criterio.name(), "SIN_RIESGO");
            }
        }

        String nivelRiesgo;
        String interpretacion;
        String descripcion;

        if (puntuacionTotal <= 12) {
            nivelRiesgo = "ALTO_RIESGO";
            interpretacion = String.format("Riesgo alto de desarrollar úlceras por presión (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación total ≤ 12 conforme a la Escala de Norton (Anexo 18 · INGER). " +
                    "Indica alta probabilidad de deterioro de la integridad cutánea y formación de úlceras por presión. " +
                    "Recomendaciones prioritarias: Implementar programa intensivo de cambios posturales cada 2 a 3 horas, " +
                    "utilizar Superficie Especial para el Manejo de la Presión (SEMP dinámico o viscoelástico), proteger prominencias óseas " +
                    "(sacro, talones, maléolos y trocánteres) mediante apósitos hidrocelulares y ácidos grasos hiperoxigenados (AGHO), " +
                    "control riguroso de humedad por incontinencia con cremas barrera y optimizar el soporte nutricional proteico.";
        } else if (puntuacionTotal <= 16) {
            nivelRiesgo = "RIESGO_MODERADO";
            interpretacion = String.format("Riesgo moderado de desarrollar úlceras por presión (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación total entre 13 y 16 conforme a la Escala de Norton (Anexo 18 · INGER). " +
                    "Indica vulnerabilidad moderada a presentar lesiones por presión en situaciones de inmovilidad prolongada o sobrecarga tisular. " +
                    "Recomendaciones: Establecer plan de movilización activa o asistida, inspección cutánea diaria de zonas de apoyo, " +
                    "hidratación tópica continua con AGHO, uso de cojines reductores de presión en sedestación y reevaluación periódica de la escala.";
        } else {
            nivelRiesgo = "RIESGO_BAJO";
            interpretacion = String.format("Riesgo bajo o sin riesgo evidente de úlceras por presión (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación superior a 16 puntos conforme a la Escala de Norton (Anexo 18 · INGER). " +
                    "La persona mayor mantiene una condición física, estado mental, movilidad y control esfinteriano que protegen la integridad de su piel. " +
                    "Recomendaciones: Fomentar el estilo de vida activo, deambulación regular, ingesta hídrica y nutricional adecuada, " +
                    "mantener higiene e hidratación dérmica habitual, y reevaluar ante cualquier cambio clínico, hospitalización o deterioro funcional agudo.";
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

