package com.inger.geriatria.carg.dto;

import com.inger.geriatria.carg.domain.NivelRiesgoCarg;
import lombok.Builder;

import java.util.List;

@Builder
public record TestDetalleResponseDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String tipoTest,
        String idPaciente,
        String idGeriatra,
        String fechaCreacion,
        int puntuacionTotal,
        int dominiosComprometidos,
        NivelRiesgoCarg nivelRiesgo,
        Integer edad,
        String interpretacion,
        String descripcion,
        String observaciones,
        CargPreviewResponseDTO.ResultadoDetalle resultado,
        List<RespuestaItemDTO> respuestas
) {}
