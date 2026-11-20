package com.inger.geriatria.carg.dto;

public record PacienteInfoDTO(
        String uidPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests
) {}
