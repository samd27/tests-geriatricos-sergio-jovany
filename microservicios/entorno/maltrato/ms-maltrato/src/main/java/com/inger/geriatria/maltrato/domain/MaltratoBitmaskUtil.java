package com.inger.geriatria.maltrato.domain;

import java.util.HashMap;
import java.util.Map;

public final class MaltratoBitmaskUtil {

    private MaltratoBitmaskUtil() {}

    /**
     * Codifica las 22 respuestas Sí/No (0=No, 1=Sí) en los 22 bits menos significativos de un Long.
     */
    public static long codificar(Map<String, Integer> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }
        long mask = 0L;
        for (MaltratoItemEnum item : MaltratoItemEnum.values()) {
            int shift = item.getNumero() - 1; // 0 a 21
            Integer valor = respuestas.get(item.name());
            if (valor == null) {
                valor = respuestas.get(String.valueOf(item.getNumero()));
            }
            if (valor != null && valor == 1) {
                mask |= (1L << shift);
            }
        }
        return mask;
    }

    /**
     * Decodifica la máscara de bits en un mapa de { P1: 0/1, ..., P22: 0/1 }.
     */
    public static Map<String, Integer> decodificar(long mask) {
        Map<String, Integer> resultado = new HashMap<>();
        for (MaltratoItemEnum item : MaltratoItemEnum.values()) {
            int shift = item.getNumero() - 1;
            int bit = (int) ((mask >> shift) & 1L);
            resultado.put(item.name(), bit);
        }
        return resultado;
    }

    /**
     * Retorna verdadero si el reactivo específico está marcado como Sí (1).
     */
    public static boolean esPositivo(long mask, MaltratoItemEnum item) {
        int shift = item.getNumero() - 1;
        return ((mask >> shift) & 1L) == 1L;
    }
}

