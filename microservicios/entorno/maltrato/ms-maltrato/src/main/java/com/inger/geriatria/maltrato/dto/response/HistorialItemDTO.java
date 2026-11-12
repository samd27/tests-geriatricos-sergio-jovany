package com.inger.geriatria.maltrato.dto.response;

import java.time.LocalDate;
import java.util.List;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        LocalDate fecha,
        int totalPositivos,
        int puntuacionTotal,
        boolean maltratoDetectado,
        String categoria,
        String nivelRiesgo,
        String interpretacion,
        List<String> dominiosAfectados
) {
    public HistorialItemDTO(
            Long idTest,
            String folio,
            Integer numeroEvaluacion,
            String idPaciente,
            String idGeriatra,
            LocalDate fechaCreacion,
            int totalPositivos,
            boolean maltratoDetectado,
            String categoria,
            String interpretacion,
            List<String> dominiosAfectados
    ) {
        this(
                idTest,
                folio,
                numeroEvaluacion,
                idPaciente,
                idGeriatra,
                fechaCreacion,
                fechaCreacion,
                totalPositivos,
                totalPositivos,
                maltratoDetectado,
                categoria,
                categoria,
                interpretacion,
                dominiosAfectados
        );
    }

    public HistorialItemDTO(
            Long idTest,
            LocalDate fecha,
            int totalPositivos,
            boolean maltratoDetectado,
            String categoria,
            String interpretacion,
            List<String> dominiosAfectados,
            String idGeriatra
    ) {
        this(
                idTest,
                idTest != null ? String.format("MALT-%04d", idTest) : null,
                1,
                null,
                idGeriatra,
                fecha,
                fecha,
                totalPositivos,
                totalPositivos,
                maltratoDetectado,
                categoria,
                categoria,
                interpretacion,
                dominiosAfectados
        );
    }
}
