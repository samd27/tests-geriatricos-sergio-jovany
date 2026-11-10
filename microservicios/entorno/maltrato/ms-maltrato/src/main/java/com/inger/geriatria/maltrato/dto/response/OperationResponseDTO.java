package com.inger.geriatria.maltrato.dto.response;

public record OperationResponseDTO(
        String operationId,
        String status,
        String message,
        PreviewResponseDTO analisis
) {}

