package com.inger.geriatria.maltrato.dto.response;

import java.util.List;

public record ResultadoDetalleDTO(
        int totalPositivos,
        boolean maltratoDetectado,
        boolean maltratoFisico,
        boolean maltratoPsicologico,
        boolean maltratoNegligencia,
        boolean maltratoEconomico,
        boolean maltratoSexual,
        String categoria,
        List<String> dominiosAfectados,
        List<String> recomendaciones
) {}

