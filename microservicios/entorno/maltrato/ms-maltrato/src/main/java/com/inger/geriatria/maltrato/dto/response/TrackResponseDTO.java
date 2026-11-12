package com.inger.geriatria.maltrato.dto.response;

public record TrackResponseDTO(
        String estado,
        String error,
        String idOperacion,
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String operationId
) {
    public TrackResponseDTO(String estado, String error, String idOperacion, Long idTest, String folio, Integer numeroEvaluacion) {
        this(estado, error, idOperacion, idTest, folio, numeroEvaluacion, idOperacion);
    }
}
