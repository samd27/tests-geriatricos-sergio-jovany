package com.inger.geriatria.norton.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El código de la sección o criterio es obligatorio")
        @Size(max = 64, message = "El código de la sección no debe exceder 64 caracteres")
        String seccion,

        @Min(value = 1, message = "El valor del reactivo de Norton debe ser mayor o igual a 1")
        @Max(value = 4, message = "El valor del reactivo de Norton debe ser menor o igual a 4")
        int valor,

        @Size(max = 255, message = "La observación clínica del criterio no debe superar 255 caracteres")
        String nota
) {}

