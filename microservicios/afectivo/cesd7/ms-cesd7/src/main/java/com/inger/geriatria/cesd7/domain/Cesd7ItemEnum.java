package com.inger.geriatria.cesd7.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum Cesd7ItemEnum {

    ITEM_1(1, "¿Sentía como si no pudiera quitarse la tristeza?", false),
    ITEM_2(2, "¿Le costaba concentrarse en lo que estaba haciendo?", false),
    ITEM_3(3, "¿Se sintió deprimido/a?", false),
    ITEM_4(4, "¿Le parecía que todo lo que hacía era un esfuerzo?", false),
    ITEM_5(5, "¿No durmió bien?", false),
    ITEM_6(6, "¿Disfrutó de la vida?", true),
    ITEM_7(7, "¿Se sintió triste?", false);

    private final int numero;
    private final String titulo;
    private final boolean invertido;

    Cesd7ItemEnum(int numero, String titulo, boolean invertido) {
        this.numero = numero;
        this.titulo = titulo;
        this.invertido = invertido;
    }

    public int getBitShift() {
        return (this.numero - 1) * 2;
    }

    public static Optional<Cesd7ItemEnum> fromCodigo(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return Optional.empty();
        }
        String clean = codigo.trim().toUpperCase();
        return Arrays.stream(values())
                .filter(item -> item.name().equalsIgnoreCase(clean) ||
                        String.valueOf(item.numero).equals(clean) ||
                        ("ITEM_" + item.numero).equalsIgnoreCase(clean))
                .findFirst();
    }
}

