package com.inger.geriatria.barreras.dto.response;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;

import java.time.LocalDate;
import java.util.List;

public record TestDetalleResponseDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        LocalDate fechaCreacion,
        ResultadoDetalleDTO resultado,
        String interpretacion,
        String descripcion,
        List<RespuestaItemDTO> respuestas
) {}
