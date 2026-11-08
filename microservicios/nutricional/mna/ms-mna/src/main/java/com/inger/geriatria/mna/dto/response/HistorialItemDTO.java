package com.inger.geriatria.mna.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int puntuacionTotal,
        String categoriaNutricional,
        String interpretacion
) {}

