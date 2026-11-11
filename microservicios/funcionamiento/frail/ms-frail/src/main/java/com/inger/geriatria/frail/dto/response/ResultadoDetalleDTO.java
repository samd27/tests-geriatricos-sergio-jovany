package com.inger.geriatria.frail.dto.response;

import java.util.Map;

public record ResultadoDetalleDTO(
        int puntuacionTotal,
        String nivelRiesgo,
        Map<String, Integer> puntajesPorCriterio,
        Map<String, String> riesgoPorCriterio,
        Integer edad,
        String observaciones
) {
}

