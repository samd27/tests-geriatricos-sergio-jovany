package com.inger.geriatria.aafp.dto.response;

public record PacienteInfoDTO(
    boolean tieneHistorial,
    long totalTests
) {}
