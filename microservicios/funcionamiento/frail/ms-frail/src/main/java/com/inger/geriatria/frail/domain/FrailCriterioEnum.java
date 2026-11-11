package com.inger.geriatria.frail.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum FrailCriterioEnum {
    FATIGA("FATIGA", 1, "Fatiga (Fatigue)", "Sensación de fatiga o cansancio en las últimas 4 semanas"),
    RESISTENCIA("RESISTENCIA", 2, "Resistencia (Resistance)", "Dificultad para subir 10 escalones (una escalera) solo y sin auxiliar"),
    AEROBICA("AEROBICA", 3, "Actividad Aeróbica (Aerobic)", "Dificultad para caminar 100 metros (dos cuadras) sin descansar y sin auxiliar"),
    ENFERMEDADES("ENFERMEDADES", 4, "Enfermedades (Illnesses)", "Presencia de 5 o más comorbilidades médicas diagnosticadas (de las 11 valoradas)"),
    PERDIDA_PESO("PERDIDA_PESO", 5, "Pérdida de Peso (Loss of weight)", "Pérdida involuntaria de peso corporal ≥ 5% en el último año");

    private final String codigo;
    private final int numero;
    private final String titulo;
    private final String descripcion;

    FrailCriterioEnum(String codigo, int numero, String titulo, String descripcion) {
        this.codigo = codigo;
        this.numero = numero;
        this.titulo = titulo;
        this.descripcion = descripcion;
    }

    public static Optional<FrailCriterioEnum> fromCodigo(String raw) {
        if (raw == null || raw.isBlank()) {
            return Optional.empty();
        }
        String clean = raw.trim().toUpperCase();
        return Arrays.stream(values())
                .filter(item -> item.name().equalsIgnoreCase(clean)
                        || item.getCodigo().equalsIgnoreCase(clean)
                        || ("CRITERIO_" + item.getNumero()).equalsIgnoreCase(clean)
                        || ("ITEM_" + item.getNumero()).equalsIgnoreCase(clean)
                        || matchAlias(item, clean))
                .findFirst();
    }

    private static boolean matchAlias(FrailCriterioEnum item, String clean) {
        return switch (item) {
            case FATIGA -> clean.equals("FATIGUE") || clean.equals("F");
            case RESISTENCIA -> clean.equals("RESISTANCE") || clean.equals("R");
            case AEROBICA -> clean.equals("AEROBIC") || clean.equals("A");
            case ENFERMEDADES -> clean.equals("ILLNESSES") || clean.equals("ILLNESS") || clean.equals("MULTIMORBILIDAD") || clean.equals("I");
            case PERDIDA_PESO -> clean.equals("LOSS_OF_WEIGHT") || clean.equals("WEIGHT_LOSS") || clean.equals("PESO") || clean.equals("L");
        };
    }
}

