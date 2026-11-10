package com.inger.geriatria.norton.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record TestRequestDTO(
        @NotBlank(message = "El identificador del paciente es obligatorio")
        @Size(min = 1, max = 64, message = "El idPaciente debe tener entre 1 y 64 caracteres")
        String idPaciente,

        @NotNull(message = "La fecha de creación es obligatoria")
        LocalDate fechaCreacion,

        @Min(value = 0, message = "La edad del paciente debe ser mayor o igual a 0")
        @Max(value = 130, message = "La edad del paciente debe ser menor o igual a 130")
        Integer edad,

        @NotEmpty(message = "La lista de respuestas de la escala de Norton es obligatoria")
        @Size(min = 5, max = 5, message = "La escala de Norton debe contener exactamente 5 criterios evaluados")
        @Valid
        List<RespuestaItemDTO> respuestas,

        @Size(max = 255, message = "Las observaciones generales no deben exceder 255 caracteres")
        String observaciones
) {}

