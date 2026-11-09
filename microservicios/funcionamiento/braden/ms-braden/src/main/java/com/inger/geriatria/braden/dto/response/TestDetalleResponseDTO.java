package com.inger.geriatria.braden.dto.response;

import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;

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
        int puntuacionTotal,
        String nivelRiesgo,
        Integer edad,
        String interpretacion,
        String descripcion,
        String observaciones,
        ResultadoDetalleDTO resultado,
        List<RespuestaItemDTO> respuestas
) {}
