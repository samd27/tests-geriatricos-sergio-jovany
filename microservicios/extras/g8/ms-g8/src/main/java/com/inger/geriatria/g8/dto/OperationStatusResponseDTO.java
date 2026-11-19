package com.inger.geriatria.g8.dto;

public record OperationStatusResponseDTO(
        String estado,
        String error,
        String idOperacion,
        Long idTest,
        String folio,
        Integer numeroEvaluacion
) {}
