package com.inger.geriatria.frail.dto.response;

import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;

import java.time.LocalDate;
import java.util.List;

public record TestDetalleResponseDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String tipoTest,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        Integer puntuacionTotal,
        String nivelRiesgo,
        Integer edad,
        String interpretacion,
        String descripcion,
        String observaciones,
        ResultadoDetalleDTO resultado,
        List<RespuestaItemDTO> respuestas
) {
}

