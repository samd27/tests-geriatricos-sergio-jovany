package com.inger.geriatria.mna.dto.response;

public record TrackResponseDTO(
        String estado,
        String error,
        String operation_id,
        Long idTest,
        String folio,
        Integer numeroEvaluacion
) {}
