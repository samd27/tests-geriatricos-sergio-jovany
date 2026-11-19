package com.inger.geriatria.aafp.domain;

public enum NivelRiesgoSocial {
    SIN_RIESGO("Sin necesidades prioritarias"),
    RIESGO_MODERADO("Necesidades sociales moderadas"),
    ALTO_RIESGO("Alto riesgo social / Alerta de seguridad");

    private final String descripcion;

    NivelRiesgoSocial(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getDescripcion() {
        return descripcion;
    }
}
