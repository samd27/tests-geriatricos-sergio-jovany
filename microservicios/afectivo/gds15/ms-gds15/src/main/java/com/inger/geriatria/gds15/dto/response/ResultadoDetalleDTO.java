package com.inger.geriatria.gds15.dto.response;

import java.util.Map;

public record ResultadoDetalleDTO(
        int puntuacionTotal,
        String categoriaDepresion,
        Map<String, Integer> puntajesPorItem,
        String observaciones
) {}

