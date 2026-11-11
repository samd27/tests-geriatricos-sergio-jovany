package com.inger.geriatria.frail.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El identificador de criterio o seccion es obligatorio")
        @Size(max = 50, message = "El identificador de criterio no puede exceder 50 caracteres")
        String seccion,

        @NotNull(message = "El valor del criterio es obligatorio")
        Integer valor,

        @Size(max = 255, message = "La nota clinica no puede exceder 255 caracteres")
        String nota
) {
    public RespuestaItemDTO(String seccion, Integer valor) {
        this(seccion, valor, null);
    }
}

