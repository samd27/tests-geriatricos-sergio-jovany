package com.inger.geriatria.cesd7.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        int puntuacionTotal,
        String categoriaDepresion,
        String interpretacion
) {}

