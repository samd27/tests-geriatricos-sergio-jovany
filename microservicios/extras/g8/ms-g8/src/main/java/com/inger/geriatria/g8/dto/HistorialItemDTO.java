package com.inger.geriatria.g8.dto;

import com.inger.geriatria.g8.domain.NivelRiesgoG8;
import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        double puntuacionTotal,
        boolean vulnerable,
        NivelRiesgoG8 nivelRiesgo,
        String clasificacionClinica,
        String descripcionClinica
) {}
