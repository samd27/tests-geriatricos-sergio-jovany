package com.inger.geriatria.mna.dto.response;

import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;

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
        String categoriaNutricional,
        String interpretacion,
        String descripcion,
        ResultadoDetalleDTO resultado,
        List<RespuestaItemDTO> respuestas
) {}
