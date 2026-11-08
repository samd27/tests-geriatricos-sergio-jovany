package com.inger.geriatria.mna.dto.response;

public record PreviewResponseDTO(
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}

