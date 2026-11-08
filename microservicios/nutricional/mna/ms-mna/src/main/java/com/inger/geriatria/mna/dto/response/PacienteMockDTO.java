package com.inger.geriatria.mna.dto.response;

public record PacienteMockDTO(
        String id,
        String nombres,
        String apellidoPaterno,
        String apellidoMaterno,
        Integer edad,
        Double peso,
        Double estatura
) {}

