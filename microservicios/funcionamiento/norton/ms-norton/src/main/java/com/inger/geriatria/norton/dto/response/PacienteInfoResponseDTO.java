package com.inger.geriatria.norton.dto.response;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {}

