package com.inger.geriatria.g8.domain;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Component
public class G8Calculator {

    public static final double CORTE_VULNERABILIDAD = 14.0;
    public static final double PUNTAJE_MAXIMO = 17.0;

    public CalculoClinicoG8 calcular(Map<String, ?> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return new CalculoClinicoG8(
                    0.0,
                    true,
                    NivelRiesgoG8.VULNERABLE,
                    "Vulnerable (Sin respuestas)",
                    "No se han registrado respuestas para la evaluación G8.",
                    true,
                    Map.of()
            );
        }

        Map<String, Number> respuestasMap = new HashMap<>();
        double suma = 0.0;

        String[] claves = {
                "p1_edad",
                "p2_ingesta",
                "p3_peso",
                "p4_movilidad",
                "p5_neuropsicologico",
                "p6_imc",
                "p7_medicamentos",
                "p8_autopercepcion"
        };

        for (String clave : claves) {
            Object obj = respuestas.get(clave);
            double val = 0.0;
            if (obj instanceof Number num) {
                val = num.doubleValue();
            } else if (obj instanceof String str) {
                try {
                    val = Double.parseDouble(str.trim());
                } catch (NumberFormatException ignored) {}
            }
            respuestasMap.put(clave, val);
            suma += val;
        }

        // Redondear a 1 decimal
        double total = Math.round(suma * 10.0) / 10.0;
        boolean vulnerable = total <= CORTE_VULNERABILIDAD;
        NivelRiesgoG8 nivel = vulnerable ? NivelRiesgoG8.VULNERABLE : NivelRiesgoG8.NO_VULNERABLE;

        String clasificacion = vulnerable
                ? "Vulnerable (Requiere Valoración Geriátrica Integral)"
                : "No vulnerable";

        String descripcion = vulnerable
                ? String.format("Puntuación obtenida: %.1f / 17 pts (punto de corte ≤ 14 pts). Paciente en riesgo de vulnerabilidad geriátrica. Se recomienda Valoración Geriátrica Integral (VGI) completa para optimizar el plan de tratamiento oncológico o médico.", total)
                : String.format("Puntuación obtenida: %.1f / 17 pts (punto de corte > 14 pts). No se detecta vulnerabilidad geriátrica significativa. El paciente puede continuar con el esquema de tratamiento oncológico o médico habitual.", total);

        return new CalculoClinicoG8(
                total,
                vulnerable,
                nivel,
                clasificacion,
                descripcion,
                vulnerable,
                respuestasMap
        );
    }
}
