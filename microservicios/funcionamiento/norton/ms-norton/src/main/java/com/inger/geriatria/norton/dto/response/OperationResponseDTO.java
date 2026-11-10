package com.inger.geriatria.norton.dto.response;

public record OperationResponseDTO(
        String estado,
        String idOperacion,
        PreviewResponseDTO analisis
) {}

