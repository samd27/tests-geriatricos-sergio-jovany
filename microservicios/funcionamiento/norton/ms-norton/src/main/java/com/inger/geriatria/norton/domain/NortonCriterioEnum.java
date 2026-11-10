package com.inger.geriatria.norton.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum NortonCriterioEnum {
    ESTADO_FISICO("ESTADO_FISICO", 1, "Estado Físico", "Valoración de la condición física general, nutrición e hidratación"),
    ESTADO_MENTAL("ESTADO_MENTAL", 2, "Estado Mental", "Nivel de alerta, conciencia y orientación témporo-espacial"),
    ACTIVIDAD("ACTIVIDAD", 3, "Actividad", "Capacidad de deambulación y autonomía motora"),
    MOVILIDAD("MOVILIDAD", 4, "Movilidad", "Capacidad para cambiar y controlar la posición del cuerpo"),
    INCONTINENCIA("INCONTINENCIA", 5, "Incontinencia", "Control de esfínteres urinario y fecal");

    private final String codigo;
    private final int numero;
    private final String titulo;
    private final String descripcion;

    NortonCriterioEnum(String codigo, int numero, String titulo, String descripcion) {
        this.codigo = codigo;
        this.numero = numero;
        this.titulo = titulo;
        this.descripcion = descripcion;
    }

    public static Optional<NortonCriterioEnum> fromCodigo(String raw) {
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

