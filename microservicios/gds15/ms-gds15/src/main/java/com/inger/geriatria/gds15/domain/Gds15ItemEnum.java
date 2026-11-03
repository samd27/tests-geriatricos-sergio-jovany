package com.inger.geriatria.gds15.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Getter
public enum Gds15ItemEnum {

    ITEM_1(1, "¿En general, está satisfecho(a) con su vida?", true),
    ITEM_2(2, "¿Ha abandonado muchas de sus tareas habituales y aficiones?", false),
    ITEM_3(3, "¿Siente que su vida está vacía?", false),
    ITEM_4(4, "¿Se siente con frecuencia aburrido(a)?", false),
    ITEM_5(5, "¿Se encuentra de buen humor la mayor parte del tiempo?", true),
    ITEM_6(6, "¿Teme que algo malo pueda ocurrirle?", false),
    ITEM_7(7, "¿Se siente feliz la mayor parte del tiempo?", true),
    ITEM_8(8, "¿Con frecuencia se siente desamparado(a), desprotegido(a)?", false),
    ITEM_9(9, "¿Prefiere usted quedarse en casa, más que salir y hacer cosas nuevas?", false),
    ITEM_10(10, "¿Cree que tiene más problemas de memoria que la mayoría de la gente?", false),
    ITEM_11(11, "¿En estos momentos, piensa que es estupendo estar vivo(a)?", true),
    ITEM_12(12, "¿Actualmente se siente un(a) inútil?", false),
    ITEM_13(13, "¿Se siente lleno(a) de energía?", true),
    ITEM_14(14, "¿Se siente sin esperanza en este momento?", false),
    ITEM_15(15, "¿Piensa que la mayoría de la gente está en mejor situación que usted?", false);

    private final int numero;
    private final String texto;
    private final boolean invertida;

    Gds15ItemEnum(int numero, String texto, boolean invertida) {
        this.numero = numero;
        this.texto = texto;
        this.invertida = invertida;
    }

    private static final Map<String, Gds15ItemEnum> POR_CODIGO = Arrays.stream(values())
            .collect(Collectors.toMap(e -> e.name().toUpperCase(), Function.identity()));

    private static final Map<Integer, Gds15ItemEnum> POR_NUMERO = Arrays.stream(values())
            .collect(Collectors.toMap(Gds15ItemEnum::getNumero, Function.identity()));

    public static Optional<Gds15ItemEnum> buscarPorCodigo(String codigo) {
        if (codigo == null) return Optional.empty();
        String normalizado = codigo.trim().toUpperCase();
        if (POR_CODIGO.containsKey(normalizado)) {
            return Optional.of(POR_CODIGO.get(normalizado));
        }
        if (normalizado.startsWith("ITEM_")) {
            try {
                int num = Integer.parseInt(normalizado.substring(5));
                return Optional.ofNullable(POR_NUMERO.get(num));
            } catch (NumberFormatException ignored) {}
        }
        try {
            int num = Integer.parseInt(normalizado);
            return Optional.ofNullable(POR_NUMERO.get(num));
        } catch (NumberFormatException ignored) {}
        return Optional.empty();
    }

    /**
     * Calcula los puntos de depresión clínica aportados por este reactivo.
     * @param respondioSi true si el paciente respondió Sí (1), false si respondió No (0).
     * @return 1 si indica síntoma depresivo, 0 si no.
     */
    public int calcularPuntos(boolean respondioSi) {
        if (invertida) {
            return respondioSi ? 0 : 1;
        } else {
            return respondioSi ? 1 : 0;
        }
    }
}

