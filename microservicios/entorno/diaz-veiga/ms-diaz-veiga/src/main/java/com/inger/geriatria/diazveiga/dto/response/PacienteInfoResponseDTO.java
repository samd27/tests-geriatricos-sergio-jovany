package com.inger.geriatria.diazveiga.dto.response;

public record PacienteInfoResponseDTO(
        String uidPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {}

