package com.inger.geriatria.barreras.dto.response;

public record TrackResponseDTO(
        String status,
        String error,
        String operation_id,
        Long idTest,
        String folio,
        Integer numeroEvaluacion
) {}
