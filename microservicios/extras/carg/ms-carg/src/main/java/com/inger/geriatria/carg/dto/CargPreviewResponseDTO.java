package com.inger.geriatria.carg.dto;

import com.inger.geriatria.carg.domain.NivelRiesgoCarg;
import lombok.Builder;

import java.util.List;
import java.util.Map;

@Builder
public record CargPreviewResponseDTO(
        ResultadoDetalle resultado,
        String interpretacion,
        String descripcion
) {
    @Builder
    public record ResultadoDetalle(
            int puntuacionTotal,
            int dominiosComprometidos,
            NivelRiesgoCarg nivelRiesgo,
            int numCaidas,
            double tiempoMarcha,
            int puntajeMiniCog,
            int puntajeGds5,
            double puntajeApoyoSocial,
            int puntajeAnsiedad,
            int numComorbilidades,
            List<String> alertas,
            Map<String, Boolean> dominiosDetalle,
            Integer edad,
            String observaciones
    ) {}
}
