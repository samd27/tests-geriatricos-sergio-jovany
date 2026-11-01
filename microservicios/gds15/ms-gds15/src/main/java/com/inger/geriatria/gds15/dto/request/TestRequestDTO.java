package com.inger.geriatria.gds15.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record TestRequestDTO(
        @NotBlank(message = "El campo 'idPaciente' es obligatorio")
        @Size(min = 1, max = 20, message = "idPaciente debe tener entre 1 y 20 caracteres")
        String idPaciente,

        @NotNull(message = "El campo 'fechaCreacion' es obligatorio")
        LocalDate fechaCreacion,

        @Size(max = 255, message = "El campo de observaciones no puede exceder 255 caracteres")
        String observaciones,

        @NotEmpty(message = "La lista de respuestas no puede estar vacia")
        @Valid
        List<RespuestaItemDTO> respuestas
) {}

