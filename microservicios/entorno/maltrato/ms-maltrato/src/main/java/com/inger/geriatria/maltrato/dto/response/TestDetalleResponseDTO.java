package com.inger.geriatria.maltrato.dto.response;

import com.inger.geriatria.maltrato.dto.request.AfectacionDetalleDTO;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record TestDetalleResponseDTO(
        Long idTest,
        String tipoTest,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion,
        String observaciones,
        Map<String, Integer> respuestas,
        Map<String, AfectacionDetalleDTO> detallesAfectaciones,
        Map<String, String> notas,
        LocalDateTime createdAt
) {}

