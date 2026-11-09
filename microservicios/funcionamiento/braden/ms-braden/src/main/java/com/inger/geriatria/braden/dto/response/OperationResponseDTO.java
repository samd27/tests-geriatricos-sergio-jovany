package com.inger.geriatria.braden.dto.response;

public record OperationResponseDTO(
        String estado,
        String idOperacion,
        PreviewResponseDTO analisis
) {}

