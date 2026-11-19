package com.inger.geriatria.g8.dto;

import com.inger.geriatria.g8.domain.CalculoClinicoG8;

public record G8PreviewResponseDTO(
        CalculoClinicoG8 resultado,
        String interpretacion,
        String descripcion
) {}
