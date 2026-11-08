package com.inger.geriatria.gds15.dto.response;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests,
        HistorialItemDTO ultimoTest
) {}
