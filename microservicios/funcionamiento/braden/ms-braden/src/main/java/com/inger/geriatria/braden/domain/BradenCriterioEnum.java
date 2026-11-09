package com.inger.geriatria.braden.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum BradenCriterioEnum {
    PERCEPCION_SENSORIAL("PERCEPCION_SENSORIAL", 1, "Percepción Sensorial", "Capacidad para reaccionar ante una molestia relacionada con la presión"),
    EXPOSICION_HUMEDAD("EXPOSICION_HUMEDAD", 2, "Exposición a la Humedad", "Nivel de exposición de la piel a la humedad"),
    ACTIVIDAD("ACTIVIDAD", 3, "Actividad", "Nivel de actividad física"),
    MOVILIDAD("MOVILIDAD", 4, "Movilidad", "Capacidad para cambiar y controlar la posición del cuerpo"),
    NUTRICION("NUTRICION", 5, "Nutrición", "Patrón usual de ingesta de alimentos"),
    ROCE_PELIGRO_LESIONES("ROCE_PELIGRO_LESIONES", 6, "Roce y Peligro de Lesiones", "Fricción y cizallamiento con sábanas, sillas o dispositivos");

    private final String codigo;
    private final int numero;
    private final String titulo;
    private final String descripcion;

    BradenCriterioEnum(String codigo, int numero, String titulo, String descripcion) {
        this.codigo = codigo;
        this.numero = numero;
        this.titulo = titulo;
        this.descripcion = descripcion;
    }

    public static Optional<BradenCriterioEnum> fromCodigo(String raw) {
        if (raw == null || raw.isBlank()) {
            return Optional.empty();
        }
        String clean = raw.trim().toUpperCase();
        return Arrays.stream(values())
                .filter(item -> item.name().equalsIgnoreCase(clean)
                        || item.getCodigo().equalsIgnoreCase(clean)
                        || ("CRITERIO_" + item.getNumero()).equalsIgnoreCase(clean)
                        || ("ITEM_" + item.getNumero()).equalsIgnoreCase(clean))
                .findFirst();
    }
}

