package com.inger.geriatria.cesd7.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record TestRequestDTO(
        @NotBlank(message = "El identificador del paciente (idPaciente) es obligatorio")
        String idPaciente,

        @NotNull(message = "La fecha de evaluacion (fechaCreacion) es obligatoria")
        LocalDate fechaCreacion,

        @Size(max = 255, message = "Las observaciones no deben exceder los 255 caracteres")
        String observaciones,

        @NotEmpty(message = "La lista de respuestas no puede estar vacia")
        List<@Valid RespuestaItemDTO> respuestas
) {}

