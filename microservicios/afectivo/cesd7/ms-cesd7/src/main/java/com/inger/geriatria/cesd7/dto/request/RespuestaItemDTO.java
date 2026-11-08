package com.inger.geriatria.cesd7.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record RespuestaItemDTO(
        @NotBlank(message = "La seccion o identificador del reactivo es obligatorio")
        String seccion,

        @Min(value = 0, message = "El valor del reactivo CESD-7 debe ser al menos 0 (Rara vez o nunca)")
        @Max(value = 3, message = "El valor del reactivo CESD-7 no puede exceder 3 (Todo el tiempo)")
        int valor,

        String nota
) {}

