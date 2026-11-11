package com.inger.geriatria.frail.dto.response;

public record PacienteInfoResponseDTO(
        String uidPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {
}

