package com.inger.geriatria.gds15.dto.response;

import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;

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
        String categoriaDepresion,
        String interpretacion,
        String descripcion,
        String observaciones,
        ResultadoDetalleDTO resultado,
        List<RespuestaItemDTO> respuestas
) {}
