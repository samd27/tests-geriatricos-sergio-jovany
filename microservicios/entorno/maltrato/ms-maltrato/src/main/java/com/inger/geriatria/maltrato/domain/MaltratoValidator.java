package com.inger.geriatria.maltrato.domain;

import java.util.Map;

public final class MaltratoValidator {

    private MaltratoValidator() {}

    public static void validarRespuestas(Map<String, Integer> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            throw new IllegalArgumentException("El conjunto de respuestas no puede estar vacío");
        }

        for (Map.Entry<String, Integer> entry : respuestas.entrySet()) {
            String clave = entry.getKey();
            Integer valor = entry.getValue();

            // Verificar reactivo válido
            MaltratoItemEnum.fromKey(clave);

            if (valor == null || (valor != 0 && valor != 1 && valor != 99)) {
                throw new IllegalArgumentException(
                        "Valor inválido para el reactivo " + clave + ": " + valor + ". Se esperaba 0 (No), 1 (Sí) o 99 (No respondió)");
            }
        }
    }
}

