package com.inger.geriatria.maltrato.dto.response;

import java.time.LocalDate;
import java.util.List;

public record HistorialItemDTO(
        Long idTest,
        LocalDate fecha,
        int totalPositivos,
        boolean maltratoDetectado,
        String categoria,
        String interpretacion,
        List<String> dominiosAfectados,
        String idGeriatra
) {}

