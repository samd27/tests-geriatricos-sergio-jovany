package com.inger.geriatria.aafp.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record AafpRequestDTO(
    @NotBlank(message = "El idPaciente es obligatorio")
    @Size(max = 64, message = "idPaciente no puede exceder 64 caracteres")
    String idPaciente,

    @NotBlank(message = "El idGeriatra es obligatorio")
    @Size(max = 32, message = "idGeriatra no puede exceder 32 caracteres")
    String idGeriatra,

    Integer edad,

    @Size(max = 255, message = "Las observaciones no pueden exceder 255 caracteres")
    String observaciones,

    @NotNull(message = "Las respuestas son obligatorias")
    Map<String, Object> respuestas
) {}
