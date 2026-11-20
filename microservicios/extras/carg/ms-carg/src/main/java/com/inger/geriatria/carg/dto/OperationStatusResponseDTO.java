package com.inger.geriatria.carg.dto;

public record OperationStatusResponseDTO(
        String operation_id,
        String status,
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String error
) {}
