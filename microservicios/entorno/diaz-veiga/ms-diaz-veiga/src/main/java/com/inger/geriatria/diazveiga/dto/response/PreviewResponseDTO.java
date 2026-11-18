package com.inger.geriatria.diazveiga.dto.response;

public record PreviewResponseDTO(
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}

