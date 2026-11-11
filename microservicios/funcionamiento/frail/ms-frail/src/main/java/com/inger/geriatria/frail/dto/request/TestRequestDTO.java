package com.inger.geriatria.frail.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

public record TestRequestDTO(
        @NotBlank(message = "El idPaciente es obligatorio")
        @Pattern(regexp = "^[a-zA-Z0-9_-]{1,64}$", message = "Formato de idPaciente invalido (alfanumerico, guion, guion bajo, max 64 caracteres)")
        String idPaciente,

        @NotNull(message = "La fecha de creacion es obligatoria")
        LocalDate fechaCreacion,

        @Min(value = 0, message = "La edad no puede ser menor a 0")
        @Max(value = 130, message = "La edad no puede ser mayor a 130")
        Integer edad,

        @Size(max = 255, message = "Las observaciones no pueden exceder 255 caracteres")
        String observaciones,

        @NotNull(message = "La lista de respuestas es obligatoria")
        @Size(min = 5, max = 5, message = "La escala FRAIL requiere exactamente 5 criterios evaluados")
        @Valid
        List<RespuestaItemDTO> respuestas
) {
}

