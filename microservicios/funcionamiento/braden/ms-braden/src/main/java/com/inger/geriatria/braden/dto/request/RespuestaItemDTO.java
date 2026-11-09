package com.inger.geriatria.braden.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El identificador del criterio o sección es obligatorio")
        @Size(max = 50, message = "El identificador del criterio no debe exceder 50 caracteres")
        String seccion,

        @Min(value = 1, message = "El valor del criterio debe ser como mínimo 1")
        @Max(value = 4, message = "El valor del criterio debe ser como máximo 4")
        int valor,

        @Size(max = 255, message = "La observación clínica no debe exceder 255 caracteres")
        String nota
) {
    public RespuestaItemDTO(String seccion, int valor) {
        this(seccion, valor, null);
    }
}

