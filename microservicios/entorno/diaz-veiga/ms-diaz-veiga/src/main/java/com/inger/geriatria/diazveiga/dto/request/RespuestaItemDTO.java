package com.inger.geriatria.diazveiga.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El identificador o código de sección es obligatorio")
        String seccion,

        @NotNull(message = "El valor numérico de la respuesta es obligatorio")
        @Min(value = 0, message = "El valor no puede ser negativo")
        @Max(value = 3, message = "El valor no puede exceder el límite permitido de 3")
        Integer valor,

        @Size(max = 255, message = "La nota por reactivo no debe exceder los 255 caracteres")
        String nota
) {}

