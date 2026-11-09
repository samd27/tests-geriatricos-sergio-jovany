package com.inger.geriatria.gds15.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int puntuacionTotal,
        String categoriaDepresion,
        String interpretacion
) {}
