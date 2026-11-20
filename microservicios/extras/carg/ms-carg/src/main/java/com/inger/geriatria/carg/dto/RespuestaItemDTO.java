package com.inger.geriatria.carg.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RespuestaItemDTO(
        @NotBlank(message = "La clave del reactivo/sección es obligatoria")
        @Size(max = 32, message = "La clave no puede superar 32 caracteres")
        String seccion,

        @NotNull(message = "El valor del reactivo no puede ser nulo")
        Number valor,

        @Size(max = 255, message = "La nota clínica no puede superar 255 caracteres")
        String nota
) {}
