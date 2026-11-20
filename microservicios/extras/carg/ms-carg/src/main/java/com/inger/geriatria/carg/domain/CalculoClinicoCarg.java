package com.inger.geriatria.carg.domain;

import lombok.Builder;
import lombok.Getter;

import java.util.List;
import java.util.Map;

@Getter
@Builder
public class CalculoClinicoCarg {
    private final int puntuacionTotal;
    private final int dominiosComprometidos;
    private final NivelRiesgoCarg nivelRiesgo;
    private final String interpretacion;
    private final String descripcion;
    private final int numCaidas;
    private final double tiempoMarcha;
    private final int puntajeMiniCog;
    private final int puntajeGds5;
    private final double puntajeApoyoSocial;
    private final int puntajeAnsiedad;
    private final int numComorbilidades;
    private final List<String> alertas;
    private final Map<String, Boolean> dominiosDetalle;
}
