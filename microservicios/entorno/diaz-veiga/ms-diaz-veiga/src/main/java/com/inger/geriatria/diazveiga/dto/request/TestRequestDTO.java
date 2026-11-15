package com.inger.geriatria.diazveiga.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record TestRequestDTO(
        @NotBlank(message = "El identificador del paciente es obligatorio")
        String idPaciente,

        @NotNull(message = "La fecha de evaluación es obligatoria")
        LocalDate fechaCreacion,

        Integer edad,

        @Size(max = 255, message = "Las observaciones no deben exceder los 255 caracteres")
        String observaciones,

        @NotEmpty(message = "El listado de respuestas del inventario Díaz-Veiga no puede estar vacío")
        List<@Valid RespuestaItemDTO> respuestas
) {}

