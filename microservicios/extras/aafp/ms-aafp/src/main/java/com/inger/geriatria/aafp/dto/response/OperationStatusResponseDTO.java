package com.inger.geriatria.aafp.dto.response;

public record OperationStatusResponseDTO(
    String estado,
    String error,
    String idOperacion,
    Long idTest,
    String folio,
    Integer numeroEvaluacion
) {}
