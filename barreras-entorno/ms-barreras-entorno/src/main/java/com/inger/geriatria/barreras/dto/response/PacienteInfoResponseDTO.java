package com.inger.geriatria.barreras.dto.response;

public record PacienteInfoResponseDTO(
        Long idPacienteLocal,
        String uidPaciente,
        boolean tieneHistorial,
        long totalTests
) {}
