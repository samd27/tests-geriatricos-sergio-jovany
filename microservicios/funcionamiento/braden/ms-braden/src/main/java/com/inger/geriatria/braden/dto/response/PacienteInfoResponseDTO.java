package com.inger.geriatria.braden.dto.response;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {}

