package com.inger.geriatria.diazveiga.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int puntuacionTotal,
        String nivelRecursos,
        String interpretacion
) {}

