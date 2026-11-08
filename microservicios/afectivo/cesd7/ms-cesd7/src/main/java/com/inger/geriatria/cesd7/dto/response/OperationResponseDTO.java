package com.inger.geriatria.cesd7.dto.response;

public record OperationResponseDTO(
        String estado,
        String operation_id,
        PreviewResponseDTO analisis
) {}

