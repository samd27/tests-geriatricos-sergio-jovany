package com.inger.geriatria.frail.dto.response;

public record TrackResponseDTO(
        String estado,
        String error,
        String idOperacion,
        Long idTest,
        String folio,
        Integer numeroEvaluacion
) {
}

