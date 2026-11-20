package com.inger.geriatria.carg.domain;

public enum NivelRiesgoCarg {
    BAJO_RIESGO("Robusto / Bajo Riesgo de Toxicidad", "Bajo riesgo de toxicidad y complicaciones en tratamiento oncológico (0-1 dominios geriátricos comprometidos)."),
    RIESGO_MODERADO("Vulnerable / Riesgo Moderado", "Vulnerabilidad geriátrica moderada. Se aconseja soporte interdisciplinario y ajuste de dosis (2-3 dominios comprometidos)."),
    ALTO_RIESGO("Frágil / Alto Riesgo de Toxicidad", "Fragilidad geriátrica con alto riesgo de quimiotoxicidad severa y pérdida funcional (≥ 4 dominios comprometidos).");

    private final String etiqueta;
    private final String recomendacion;

    NivelRiesgoCarg(String etiqueta, String recomendacion) {
        this.etiqueta = etiqueta;
        this.recomendacion = recomendacion;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public String getRecomendacion() {
        return recomendacion;
    }
}
