package com.inger.geriatria.maltrato.dto.response;

import com.inger.geriatria.maltrato.dto.request.AfectacionDetalleDTO;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record TestDetalleResponseDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String tipoTest,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int totalPositivos,
        int puntuacionTotal,
        String nivelRiesgo,
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion,
        String observaciones,
        Map<String, Integer> respuestas,
        Map<String, AfectacionDetalleDTO> detallesAfectaciones,
        Map<String, String> notas,
        LocalDateTime createdAt
) {
    public TestDetalleResponseDTO(
            Long idTest,
            String tipoTest,
            String idPaciente,
            String idGeriatra,
            LocalDate fechaCreacion,
            ResultadoDetalleDTO resultado,
            String interpretacion,
            String descripcion,
            String observaciones,
            Map<String, Integer> respuestas,
            Map<String, AfectacionDetalleDTO> detallesAfectaciones,
            Map<String, String> notas,
            LocalDateTime createdAt
    ) {
        this(
                idTest,
                idTest != null ? String.format("MALT-%04d", idTest) : null,
                1,
                tipoTest,
                idPaciente,
                idGeriatra,
                fechaCreacion,
                resultado != null ? resultado.totalPositivos() : 0,
                resultado != null ? resultado.totalPositivos() : 0,
                resultado != null ? resultado.categoria() : "SIN_MALTRATO",
                resultado,
                interpretacion,
                descripcion,
                observaciones,
                respuestas,
                detallesAfectaciones,
                notas,
                createdAt
        );
    }
}
