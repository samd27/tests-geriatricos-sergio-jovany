package com.inger.geriatria.norton.dto.response;

public record TrackResponseDTO(
        String estado,
        String error,
        String idOperacion,
        Long idTest,
        String folio,
        Integer numeroEvaluacion
) {}

