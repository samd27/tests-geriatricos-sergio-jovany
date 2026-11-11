package com.inger.geriatria.frail.domain;

import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;
import com.inger.geriatria.frail.dto.response.PreviewResponseDTO;
import com.inger.geriatria.frail.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class FrailCalculator {

    public static final int PUNTUACION_MINIMA = 0;
    public static final int PUNTUACION_MAXIMA = 5;

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, Integer edad, String observaciones) {
        int puntuacionTotal = 0;
        Map<String, Integer> puntajesPorCriterio = new LinkedHashMap<>();
        Map<String, String> riesgoPorCriterio = new LinkedHashMap<>();

        Map<FrailCriterioEnum, Integer> mapaRespuestas = new LinkedHashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                FrailCriterioEnum.fromCodigo(r.seccion()).ifPresent(criterio ->
                        mapaRespuestas.put(criterio, r.valor())
                );
            }
        }

        for (FrailCriterioEnum criterio : FrailCriterioEnum.values()) {
            int valorOriginal = mapaRespuestas.getOrDefault(criterio, 0);
            int puntosCalculados = calcularPuntosItem(criterio, valorOriginal);

            puntuacionTotal += puntosCalculados;
            puntajesPorCriterio.put(criterio.name(), puntosCalculados);

            if (puntosCalculados > 0) {
                riesgoPorCriterio.put(criterio.name(), "CON_RIESGO");
            } else {
                riesgoPorCriterio.put(criterio.name(), "SIN_RIESGO");
            }
        }

        String nivelRiesgo;
        String interpretacion;
        String descripcion;

        if (puntuacionTotal >= 3) {
            nivelRiesgo = "PROBABLE_FRAGILIDAD";
            interpretacion = String.format("Probable fragilidad (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación de 3 a 5 puntos en la Escala FRAIL (Anexo 10 · INGER). " +
                    "Indica probable síndrome de fragilidad en la persona mayor. " +
                    "Recomendaciones prioritarias: Realizar Valoración Geriátrica Integral multidimensional exhaustiva, " +
                    "prescribir programa de ejercicio físico multicomponente adaptado (fuerza, resistencia, equilibrio y marcha), " +
                    "evaluar soporte nutricional proteico-calórico y corrección de déficits vitamínicos, " +
                    "revisión exhaustiva de fármacos para desprescripción y evitar polifarmacia, y valorar red de apoyo familiar o social.";
        } else if (puntuacionTotal >= 1) {
            nivelRiesgo = "PROBABLE_PREFRAGILIDAD";
            interpretacion = String.format("Probable pre-fragilidad (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación de 1 a 2 puntos en la Escala FRAIL (Anexo 10 · INGER). " +
                    "Indica estado de probable pre-fragilidad, un estadio potencialmente reversible de vulnerabilidad incrementada ante estresores. " +
                    "Recomendaciones: Fomentar intervención activa con ejercicio físico progresivo, optimización de la ingesta nutricional, " +
                    "manejo y control estricto de enfermedades crónicas, y seguimiento clínico periódico semestral para prevenir el avance hacia fragilidad establecida.";
        } else {
            nivelRiesgo = "ROBUSTEZ";
            interpretacion = String.format("Sin fragilidad o robustez (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);
            descripcion = "Puntuación de 0 puntos en la Escala FRAIL (Anexo 10 · INGER). " +
                    "La persona mayor no presenta criterios de fragilidad y se clasifica como robusta. " +
                    "Recomendaciones: Promover el mantenimiento de hábitos de vida saludables, actividad física aeróbica y de fortalecimiento regular, " +
                    "dieta equilibrada y controles médicos preventivos anuales.";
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

    public static int calcularPuntosItem(FrailCriterioEnum criterio, int valor) {
        return switch (criterio) {
            // Fatiga: 1 (Todo el tiempo) o 2 (La mayor parte del tiempo) = 1 punto; 3, 4, 5 = 0 puntos.
            // Si viene binario directo 1 (Sí fatiga) = 1 punto, 0 (No fatiga) = 0 puntos.
            case FATIGA -> (valor == 1 || valor == 2) ? 1 : 0;

            // Resistencia: 1 (Sí dificultad para subir 10 escalones) = 1 punto; 0 (No) = 0 puntos.
            case RESISTENCIA -> (valor == 1) ? 1 : 0;

            // Actividad aeróbica: 1 (Sí dificultad para caminar 100m) = 1 punto; 0 (No) = 0 puntos.
            case AEROBICA -> (valor == 1) ? 1 : 0;

            // Enfermedades: 1 (Sí, 5 o más enfermedades) = 1 punto; 0 (No, 0-4) = 0 puntos.
            // Si viene el conteo de enfermedades: 5 a 11 = 1 punto; 0 a 4 = 0 puntos.
            case ENFERMEDADES -> (valor == 1 || valor >= 5) ? 1 : 0;

            // Pérdida de peso: 1 (Sí, pérdida ≥ 5%) = 1 punto; 0 (No, pérdida < 5%) = 0 puntos.
            case PERDIDA_PESO -> (valor == 1) ? 1 : 0;
        };
    }
}

