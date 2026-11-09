package com.inger.geriatria.braden.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int puntuacionTotal,
        String nivelRiesgo,
        String interpretacion
) {}
