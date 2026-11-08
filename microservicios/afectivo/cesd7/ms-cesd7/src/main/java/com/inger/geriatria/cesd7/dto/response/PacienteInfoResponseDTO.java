package com.inger.geriatria.cesd7.dto.response;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        boolean tieneHistorial,
        long totalTests,
        HistorialItemDTO ultimoTest
) {}

