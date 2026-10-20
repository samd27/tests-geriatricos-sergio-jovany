package com.inger.geriatria.barreras.dto.response;

public record PreviewResponseDTO(
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}
