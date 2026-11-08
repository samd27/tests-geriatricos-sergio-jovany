package com.inger.geriatria.gds15.dto.response;

public record OperationResponseDTO(
        String estado,
        String operation_id,
        PreviewResponseDTO analisis
) {}

