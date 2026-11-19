package com.inger.geriatria.aafp.dto.response;

public record OperationResponseDTO(
    String estado,
    String idOperacion,
    AafpPreviewResponseDTO analisis
) {}
