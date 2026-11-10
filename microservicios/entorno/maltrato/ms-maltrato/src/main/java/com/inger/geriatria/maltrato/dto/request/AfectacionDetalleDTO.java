package com.inger.geriatria.maltrato.dto.request;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AfectacionDetalleDTO(
        Integer frecuencia,
        Integer anios,
        String parentesco,
        String sexoAgresor
) {}

