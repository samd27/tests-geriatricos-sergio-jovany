package com.inger.geriatria.oars.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RespuestaItemDTO(
        @NotBlank(message = "El identificador o código de sección es obligatorio")
        String seccion,

        @NotNull(message = "El valor numérico de la respuesta es obligatorio")
        @Min(value = 0, message = "El valor no puede ser negativo")
        @Max(value = 15, message = "El valor no puede exceder el límite permitido de 15")
        Integer valor,

        String nota
) {}

