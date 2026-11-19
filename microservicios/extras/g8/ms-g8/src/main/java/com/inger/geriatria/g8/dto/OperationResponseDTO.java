package com.inger.geriatria.g8.dto;

public record OperationResponseDTO(
        String estado,
        String idOperacion,
        G8PreviewResponseDTO analisis
) {}
