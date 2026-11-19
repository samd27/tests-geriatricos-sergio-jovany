package com.inger.geriatria.aafp.domain;

import java.util.Map;

public record CalculoClinicoAafp(
    int totalNecesidadesSociales,
    int puntuacionHits,
    boolean deseaAsistencia,
    Map<String, Boolean> necesidadesPorDimension,
    NivelRiesgoSocial nivelRiesgo,
    String clasificacionClinica,
    String descripcionClinica,
    long respuestasBinarias,
    String respuestasJson
) {}
