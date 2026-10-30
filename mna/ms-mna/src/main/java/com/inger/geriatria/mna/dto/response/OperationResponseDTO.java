package com.inger.geriatria.mna.dto.response;

public record OperationResponseDTO(
        String estado,
        String operation_id,
        PreviewResponseDTO analisis
) {
    public OperationResponseDTO(String estado, String operation_id) {
        this(estado, operation_id, null);
    }
}

