package com.inger.geriatria.maltrato.dto.response;

public record PreviewResponseDTO(
        String idPaciente,
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion
) {}

