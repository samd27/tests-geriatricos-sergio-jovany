package com.inger.geriatria.maltrato.dto.response;

public record OperationResponseDTO(
        String operationId,
        String status,
        String message,
        PreviewResponseDTO analisis,
        String idOperacion,
        String estado
) {
    public OperationResponseDTO(String operationId, String status, String message, PreviewResponseDTO analisis) {
        this(operationId, status, message, analisis, operationId, status);
    }

    public OperationResponseDTO(String estado, String idOperacion, PreviewResponseDTO analisis) {
        this(idOperacion, estado, "Evaluación recibida", analisis, idOperacion, estado);
    }
}
