package com.inger.geriatria.mna.dto.response;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests,
        HistorialItemDTO ultimoTest
) {}

