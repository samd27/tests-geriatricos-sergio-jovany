package com.inger.geriatria.g8.domain;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Set;

@Component
public class G8Validator {

    private static final Map<String, Set<Double>> RANGOS_VALIDOS = Map.of(
            "p1_edad", Set.of(0.0, 1.0, 2.0),
            "p2_ingesta", Set.of(0.0, 1.0, 2.0),
            "p3_peso", Set.of(0.0, 1.0, 2.0, 3.0),
            "p4_movilidad", Set.of(0.0, 1.0, 2.0),
            "p5_neuropsicologico", Set.of(0.0, 1.0, 2.0),
            "p6_imc", Set.of(0.0, 1.0, 2.0, 3.0),
            "p7_medicamentos", Set.of(0.0, 1.0),
            "p8_autopercepcion", Set.of(0.0, 0.5, 1.0, 2.0)
    );

    public void validar(Map<String, ?> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            throw new IllegalArgumentException("El cuestionario G8 debe contener respuestas para los 8 reactivos clínicos.");
        }

        for (Map.Entry<String, Set<Double>> entry : RANGOS_VALIDOS.entrySet()) {
            String clave = entry.getKey();
            Set<Double> permitidos = entry.getValue();

            if (!respuestas.containsKey(clave) || respuestas.get(clave) == null) {
                throw new IllegalArgumentException("Falta responder el reactivo obligatorio: " + clave);
            }

            Object valObj = respuestas.get(clave);
            double val;
            if (valObj instanceof Number num) {
                val = num.doubleValue();
            } else if (valObj instanceof String str) {
                try {
                    val = Double.parseDouble(str.trim());
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException("Valor no numérico para el reactivo " + clave + ": " + valObj);
                }
            } else {
                throw new IllegalArgumentException("Tipo de dato inválido para el reactivo " + clave + ": " + valObj);
            }

            if (!permitidos.contains(val)) {
                throw new IllegalArgumentException("Valor fuera de rango (" + val + ") para el reactivo: " + clave);
            }
        }
    }
}
