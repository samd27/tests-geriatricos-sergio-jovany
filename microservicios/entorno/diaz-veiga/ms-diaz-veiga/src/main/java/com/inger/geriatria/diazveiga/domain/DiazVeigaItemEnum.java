package com.inger.geriatria.diazveiga.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

/**
 * Reactivos oficiales del Inventario de recursos sociales en personas mayores Díaz-Veiga
 * (Guía de Instrumentos de Evaluación Geriátrica Integral INGER, Anexo 24, pp. 83 y 120).
 */
@Getter
public enum DiazVeigaItemEnum {
    // Bloque I: Identificación
    ESTADO_CIVIL(0, "P1", "Identificación", "Estado civil", 1, 3),
    TIENE_HIJOS(1, "P2", "Identificación", "¿Tiene usted hijos?", 1, 2),
    TIENE_PARIENTES(2, "P3", "Identificación", "¿Tiene usted \"parientes\": sobrinos, hermanos, primos, etc.?", 1, 2),
    TIENE_AMIGOS(3, "P4", "Identificación", "¿Tiene usted relación con amigos?", 1, 2),

    // Bloque II: Análisis de las relaciones - Cónyuge
    CONYUGE_FRECUENCIA(4, "P5", "Cónyuge", "¿Con qué frecuencia ve y habla usted con su cónyuge?", 0, 3),
    CONYUGE_APOYO(5, "P6", "Cónyuge", "¿Qué tipo de apoyo le proporciona la relación con su cónyuge?", 0, 2),
    CONYUGE_SATISFACCION(6, "P7", "Cónyuge", "¿En qué grado está satisfecho de la relación que tiene con su cónyuge?", 0, 3),

    // Bloque II: Análisis de las relaciones - Hijos
    HIJOS_FRECUENCIA(7, "P8", "Hijos", "¿Con qué frecuencia ve y habla usted con sus hijos?", 0, 3),
    HIJOS_APOYO(8, "P9", "Hijos", "¿Qué tipo de apoyo le proporcionan sus hijos?", 0, 2),
    HIJOS_SATISFACCION(9, "P10", "Hijos", "¿En qué grado está satisfecho de la relación que tiene con sus hijos?", 0, 3),

    // Bloque II: Análisis de las relaciones - Familiares próximos
    FAMILIARES_FRECUENCIA(10, "P11", "Familiares próximos", "¿Con qué frecuencia ve y habla usted con sus familiares o parientes?", 0, 3),
    FAMILIARES_APOYO(11, "P12", "Familiares próximos", "¿Qué tipo de apoyo le proporcionan estos familiares?", 0, 2),
    FAMILIARES_SATISFACCION(12, "P13", "Familiares próximos", "¿En qué grado está satisfecho de la relación con estas personas?", 0, 3),

    // Bloque II: Análisis de las relaciones - Amigos
    AMIGOS_FRECUENCIA(13, "P14", "Amigos", "¿Con qué frecuencia ve y habla usted con sus amigos?", 0, 3),
    AMIGOS_APOYO(14, "P15", "Amigos", "¿Qué tipo de apoyo le proporcionan estas personas?", 0, 2),
    AMIGOS_SATISFACCION(15, "P16", "Amigos", "¿En qué grado está satisfecho de la relación con sus amigos?", 0, 3);

    private final int bitOffset; // Índice 0..15, 3 bits por reactivo (48 bits totales)
    private final String codigo;
    private final String bloque;
    private final String titulo;
    private final int valorMinimo;
    private final int valorMaximo;

    DiazVeigaItemEnum(int bitOffset, String codigo, String bloque, String titulo, int valorMinimo, int valorMaximo) {
        this.bitOffset = bitOffset;
        this.codigo = codigo;
        this.bloque = bloque;
        this.titulo = titulo;
        this.valorMinimo = valorMinimo;
        this.valorMaximo = valorMaximo;
    }

    public static Optional<DiazVeigaItemEnum> fromCodigo(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return Optional.empty();
        }
        String clean = codigo.trim();
        return Arrays.stream(values())
                .filter(i -> i.getCodigo().equalsIgnoreCase(clean) || i.name().equalsIgnoreCase(clean))
                .findFirst();
    }
}

