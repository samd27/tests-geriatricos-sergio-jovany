package com.inger.geriatria.oars.dto.response;

public record PreviewResponseDTO(
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}

