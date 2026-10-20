package com.inger.geriatria.barreras.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "El campo 'seccion' no puede estar vacio")
        String seccion,

        @NotNull(message = "El campo 'valor' es obligatorio")
        Integer valor,

        @Size(max = 255, message = "La nota no debe exceder 255 caracteres")
        String nota
) {}
