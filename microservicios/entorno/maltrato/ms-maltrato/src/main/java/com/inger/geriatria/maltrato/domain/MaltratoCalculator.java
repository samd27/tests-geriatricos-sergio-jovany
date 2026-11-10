package com.inger.geriatria.maltrato.domain;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class MaltratoCalculator {

    private MaltratoCalculator() {}

    public record CalculoResultado(
            int totalPositivos,
            boolean maltratoDetectado,
            boolean maltratoFisico,
            boolean maltratoPsicologico,
            boolean maltratoNegligencia,
            boolean maltratoEconomico,
            boolean maltratoSexual,
            String categoria,
            String interpretacion,
            String descripcion,
            List<String> dominiosAfectados,
            List<String> recomendaciones
    ) {}

    public static CalculoResultado calcular(Map<String, Integer> respuestas) {
        int totalPositivos = 0;
        boolean fisico = false;
        boolean psicologico = false;
        boolean negligencia = false;
        boolean economico = false;
        boolean sexual = false;

        List<String> dominiosAfectados = new ArrayList<>();

        if (respuestas != null) {
            for (MaltratoItemEnum item : MaltratoItemEnum.values()) {
                Integer val = respuestas.get(item.name());
                if (val == null) {
                    val = respuestas.get(String.valueOf(item.getNumero()));
                }
                if (val != null && val == 1) {
                    totalPositivos++;
                    switch (item.getDominio()) {
                        case FISICO -> fisico = true;
                        case PSICOLOGICO -> psicologico = true;
                        case NEGLIGENCIA -> negligencia = true;
                        case ECONOMICO -> economico = true;
                        case SEXUAL -> sexual = true;
                    }
                }
            }
        }

        if (fisico) dominiosAfectados.add("Maltrato Físico");
        if (psicologico) dominiosAfectados.add("Maltrato Psicológico");
        if (negligencia) dominiosAfectados.add("Negligencia");
        if (economico) dominiosAfectados.add("Maltrato Económico / Financiero");
        if (sexual) dominiosAfectados.add("Maltrato Sexual");

        boolean detectado = totalPositivos > 0;
        String categoria = detectado ? "PROBABLE_MALTRATO" : "SIN_MALTRATO";
        String interpretacion = detectado
                ? "Presencia de probable maltrato"
                : "Ausencia de sospecha de maltrato";

        List<String> recomendaciones = new ArrayList<>();
        StringBuilder desc = new StringBuilder();

        if (detectado) {
            desc.append("Se identificaron indicadores descriptivos de probable maltrato en ").append(totalPositivos)
                .append(" de los 22 reactivos evaluados en la persona mayor. ");
            desc.append("Dominios clínicos con reporte positivo: ")
                .append(String.join(", ", dominiosAfectados)).append(". ");

            if (fisico || sexual) {
                recomendaciones.add("Activación prioritaria del protocolo de salvaguarda física e integridad personal.");
                recomendaciones.add("Exploración física detallada para descartar o documentar lesiones agudas o crónicas.");
                recomendaciones.add("Canalización urgente a Trabajo Social para enlace con la Fiscalía Especializada en Adultos Mayores o Ministerio Público.");
            }
            if (negligencia) {
                recomendaciones.add("Evaluación de la sobrecarga del cuidador primario (Escala de Zarit) y valoración de recursos de apoyo social (OARS).");
                recomendaciones.add("Revisión de la adherencia terapéutica y plan de suministro supervisado de fármacos y alimentación.");
            }
            if (psicologico) {
                recomendaciones.add("Canalización al servicio de Psicología / Salud Mental para soporte emocional y manejo de angustia o depresión.");
            }
            if (economico) {
                recomendaciones.add("Asesoría jurídica y patrimonial para la protección de bienes, pensiones y cuentas de la persona mayor.");
            }
            recomendaciones.add("Planificar seguimiento interdisciplinario en consulta geriátrica en un plazo no mayor a 15 días.");
        } else {
            desc.append("La persona mayor no refiere situaciones de maltrato en los últimos 12 meses dentro o fuera del hogar. ");
            desc.append("Se mantiene tamizaje negativo para los dominios físico, psicológico, negligencia, económico y sexual. ");
            recomendaciones.add("Continuar con medidas de promoción del buen trato y fortalecimiento de redes de apoyo familiar.");
            recomendaciones.add("Reevaluar periódicamente o ante cualquier cambio en el estado anímico, cognitivo o del entorno cuidador.");
        }

        return new CalculoResultado(
                totalPositivos,
                detectado,
                fisico,
                psicologico,
                negligencia,
                economico,
                sexual,
                categoria,
                interpretacion,
                desc.toString().trim(),
                dominiosAfectados,
                recomendaciones
        );
    }
}

