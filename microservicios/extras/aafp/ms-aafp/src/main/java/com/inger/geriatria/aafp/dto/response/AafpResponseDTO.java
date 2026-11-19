package com.inger.geriatria.aafp.dto.response;

import com.inger.geriatria.aafp.domain.NivelRiesgoSocial;

import java.util.Map;

public record AafpResponseDTO(
    int totalNecesidadesSociales,
    int puntuacionHits,
    boolean deseaAsistencia,
    Map<String, Boolean> necesidadesPorDimension,
    NivelRiesgoSocial nivelRiesgo,
    String clasificacionClinica,
    String descripcionClinica,
    String observaciones
) {}
