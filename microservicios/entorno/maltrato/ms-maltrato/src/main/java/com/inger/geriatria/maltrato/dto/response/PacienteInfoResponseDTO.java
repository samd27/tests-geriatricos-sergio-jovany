package com.inger.geriatria.maltrato.dto.response;

import java.util.List;

public record PacienteInfoResponseDTO(
        String idPaciente,
        Long idPacienteLocal,
        int totalEvaluaciones,
        HistorialItemDTO ultimaEvaluacion,
        List<HistorialItemDTO> historialReciente
) {}

