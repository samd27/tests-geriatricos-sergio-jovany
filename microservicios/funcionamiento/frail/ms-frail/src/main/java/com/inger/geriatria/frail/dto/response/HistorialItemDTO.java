package com.inger.geriatria.frail.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        Integer puntuacionTotal,
        String nivelRiesgo,
        String interpretacion
) {
}

