package com.inger.geriatria.g8.domain;

import java.util.Map;

public record CalculoClinicoG8(
        double puntuacionTotal,
        boolean vulnerable,
        NivelRiesgoG8 nivelRiesgo,
        String clasificacionClinica,
        String descripcionClinica,
        boolean requiereVgiCompleta,
        Map<String, Number> respuestasPorPregunta
) {}
