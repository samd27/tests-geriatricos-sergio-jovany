package com.inger.geriatria.maltrato.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.Map;

public record TestRequestDTO(
        @NotBlank(message = "El identificador del paciente es obligatorio")
        String idPaciente,

        @NotNull(message = "La fecha de evaluación es obligatoria")
        LocalDate fecha,

        @NotNull(message = "El mapa de respuestas es obligatorio")
        Map<String, Integer> respuestas,

        Map<String, AfectacionDetalleDTO> detallesAfectaciones,

        Map<String, String> notas,

        String observaciones
) {}

