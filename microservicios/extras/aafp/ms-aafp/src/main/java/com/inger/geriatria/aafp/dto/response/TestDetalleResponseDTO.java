package com.inger.geriatria.aafp.dto.response;

import com.inger.geriatria.aafp.domain.NivelRiesgoSocial;

import java.time.LocalDate;
import java.util.Map;

public record TestDetalleResponseDTO(
    Long idTest,
    String folio,
    Integer numeroEvaluacion,
    String idPaciente,
    String idGeriatra,
    LocalDate fechaCreacion,
    int totalNecesidadesSociales,
    int puntuacionHits,
    boolean deseaAsistencia,
    NivelRiesgoSocial nivelRiesgo,
    String clasificacionClinica,
    String descripcionClinica,
    String observaciones,
    Map<String, Object> respuestas,
    Map<String, Boolean> necesidadesPorDimension
) {}
