package com.inger.geriatria.gds15.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El identificador de seccion o item es obligatorio")
        @Size(max = 50, message = "El identificador de seccion no puede superar 50 caracteres")
        String seccion,

        @NotNull(message = "El valor numerico de la respuesta es obligatorio")
        Integer valor,

        @Size(max = 255, message = "La nota clinica no puede exceder 255 caracteres")
        String nota
) {}

