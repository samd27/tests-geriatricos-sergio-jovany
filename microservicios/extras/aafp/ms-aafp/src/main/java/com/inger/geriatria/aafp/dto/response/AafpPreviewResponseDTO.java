package com.inger.geriatria.aafp.dto.response;

public record AafpPreviewResponseDTO(
    AafpResponseDTO resultado,
    String interpretacion,
    String descripcion
) {}
