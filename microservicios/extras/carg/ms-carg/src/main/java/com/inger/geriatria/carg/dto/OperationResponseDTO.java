package com.inger.geriatria.carg.dto;

public record OperationResponseDTO(
        String status,
        String operation_id,
        CargPreviewResponseDTO analisis
) {}
