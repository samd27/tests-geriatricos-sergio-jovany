package com.inger.geriatria.carg.dto;

import com.inger.geriatria.carg.domain.NivelRiesgoCarg;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        String idPaciente,
        String idGeriatra,
        String fechaCreacion,
        int puntuacionTotal,
        int dominiosComprometidos,
        NivelRiesgoCarg nivelRiesgo,
        String interpretacion
) {}
