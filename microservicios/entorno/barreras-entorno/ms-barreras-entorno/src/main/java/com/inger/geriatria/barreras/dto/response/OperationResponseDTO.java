package com.inger.geriatria.barreras.dto.response;

public record OperationResponseDTO(
        String status,
        String operation_id,
        PreviewResponseDTO analisis
) {
    public OperationResponseDTO(String status, String operation_id) {
        this(status, operation_id, null);
    }
}
