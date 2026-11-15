package com.inger.geriatria.diazveiga.dto.response;

import java.util.Map;

public record ResultadoDetalleDTO(
        int puntuacionTotal,
        String nivelRecursos,
        Map<String, Integer> puntajesPorItem,
        Map<String, String> clasificacionPorItem,
        Integer edad,
        String observaciones
) {}

