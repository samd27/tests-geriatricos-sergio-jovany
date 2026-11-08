package com.inger.geriatria.cesd7.dto.response;

public record PreviewResponseDTO(
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}

