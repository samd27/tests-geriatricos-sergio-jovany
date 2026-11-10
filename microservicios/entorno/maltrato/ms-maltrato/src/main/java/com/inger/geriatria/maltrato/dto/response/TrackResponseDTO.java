package com.inger.geriatria.maltrato.dto.response;

public record TrackResponseDTO(
        String operationId,
        String estado,
        Long idTest,
        String error
) {}

