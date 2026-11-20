package com.inger.geriatria.carg.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CargRequestDTO(
        @NotBlank(message = "El idPaciente es obligatorio")
        @Size(max = 64, message = "El idPaciente no puede exceder 64 caracteres")
        String idPaciente,

        @Size(max = 64, message = "El idGeriatra no puede exceder 64 caracteres")
        String idGeriatra,

        String fechaCreacion,

        Integer edad,

        @Size(max = 2000, message = "Las observaciones no pueden exceder 2000 caracteres")
        String observaciones,

        @NotEmpty(message = "La lista de respuestas no puede estar vacía")
        @Valid
        List<RespuestaItemDTO> respuestas
) {}
