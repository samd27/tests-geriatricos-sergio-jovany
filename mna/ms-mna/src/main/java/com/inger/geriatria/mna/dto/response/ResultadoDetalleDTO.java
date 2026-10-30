package com.inger.geriatria.mna.dto.response;

public record ResultadoDetalleDTO(
        int puntajeA,
        int puntajeB,
        int puntajeC,
        int puntajeD,
        int puntajeE,
        String tipoF,
        int puntajeF,
        Double pesoKg,
        Double tallaM,
        Double imc,
        Double circunferenciaPantorrillaCm,
        int puntuacionTotal,
        String categoriaNutricional,
        String observaciones
) {}

