package com.inger.geriatria.oars.dto.response;

import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;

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
        String nivelRecursos,
        Integer edad,
        String interpretacion,
        String descripcion,
        String observaciones,
        ResultadoDetalleDTO resultado,
        List<RespuestaItemDTO> respuestas
) {}

