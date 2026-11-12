package com.inger.geriatria.oars.dto.response;

public record PacienteInfoResponseDTO(
        String uidPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {}

