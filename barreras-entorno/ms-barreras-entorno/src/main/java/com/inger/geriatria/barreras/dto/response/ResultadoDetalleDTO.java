package com.inger.geriatria.barreras.dto.response;

public record ResultadoDetalleDTO(
        boolean barrerasMovilidadDomicilio,
        boolean barrerasMovilidadExterior,
        boolean barrerasMovilidadTransporte,
        String barrerasActividadFisica,
        String barrerasDispositivosAuxiliares,
        String barrerasParticipacionSocial,
        String otrasBarreras
) {}
