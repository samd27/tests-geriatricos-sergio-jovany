package com.inger.geriatria.frail.dto.response;

public record OperationResponseDTO(
        String estado,
        String idOperacion,
        PreviewResponseDTO analisis
) {
}

