package com.inger.geriatria.g8.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.Map;

public record G8RequestDTO(
        @NotBlank(message = "idPaciente es obligatorio")
        String idPaciente,

        @NotBlank(message = "idGeriatra es obligatorio")
        String idGeriatra,

        @NotNull(message = "respuestas es obligatorio")
        Map<String, Object> respuestas,

        String observaciones
) {}
