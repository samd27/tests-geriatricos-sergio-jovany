package com.inger.geriatria.maltrato.dto.request;

import jakarta.validation.constraints.NotNull;

public record RespuestaItemDTO(
        @NotNull(message = "El identificador del reactivo es obligatorio")
        String reactivo,

        @NotNull(message = "El valor del reactivo es obligatorio (0 o 1)")
        Integer valor,

        AfectacionDetalleDTO detalle,

        String nota
) {}

