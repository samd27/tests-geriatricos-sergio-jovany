package com.inger.geriatria.barreras.dto.response;

import java.time.LocalDate;

public record HistorialItemDTO(
        Long idTest,
        String folio,
        Integer numeroEvaluacion,
        LocalDate fechaCreacion,
        String interpretacion,
        boolean barrerasMovilidadDomicilio,
        boolean barrerasMovilidadExterior,
        boolean barrerasMovilidadTransporte,
        String barrerasActividadFisica,
        String barrerasDispositivosAuxiliares
) {}
