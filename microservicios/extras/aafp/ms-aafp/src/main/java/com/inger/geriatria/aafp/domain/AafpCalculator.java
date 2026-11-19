package com.inger.geriatria.aafp.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class AafpCalculator {

    private final ObjectMapper objectMapper;

    public AafpCalculator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public CalculoClinicoAafp calcular(Map<String, Object> respuestas) {
        if (respuestas == null) {
            respuestas = Map.of();
        }

        Map<String, Boolean> dimensiones = new LinkedHashMap<>();

        // 1. Vivienda
        int p1 = parsearEntero(respuestas.get("P1"), 3);
        boolean p1Riesgo = (p1 == 1 || p1 == 2);
        boolean p2Riesgo = false;
        Object p2Obj = respuestas.get("P2");
        if (p2Obj instanceof List<?> list) {
            p2Riesgo = list.stream().anyMatch(val -> val != null && !"NINGUNA".equalsIgnoreCase(val.toString()));
        } else if (p2Obj != null) {
            p2Riesgo = !"NINGUNA".equalsIgnoreCase(p2Obj.toString());
        }
        dimensiones.put("Vivienda", p1Riesgo || p2Riesgo);

        // 2. Alimentos
        int p3 = parsearEntero(respuestas.get("P3"), 3);
        int p4 = parsearEntero(respuestas.get("P4"), 3);
        dimensiones.put("Alimentos", (p3 == 1 || p3 == 2 || p4 == 1 || p4 == 2));

        // 3. Transporte
        boolean p5Riesgo = false;
        Object p5Obj = respuestas.get("P5");
        if (p5Obj instanceof List<?> list) {
            p5Riesgo = list.stream().anyMatch(val -> val != null && !"NO".equalsIgnoreCase(val.toString()));
        } else if (p5Obj != null) {
            p5Riesgo = !"NO".equalsIgnoreCase(p5Obj.toString());
        }
        dimensiones.put("Transporte", p5Riesgo);

        // 4. Servicios Públicos
        int p6 = parsearEntero(respuestas.get("P6"), 2);
        dimensiones.put("Servicios", (p6 == 1 || p6 == 3));

        // 5. Cuidado de Niños
        int p7 = parsearEntero(respuestas.get("P7"), 2);
        dimensiones.put("Cuidado de Niños", (p7 == 1));

        // 6. Empleo
        int p8 = parsearEntero(respuestas.get("P8"), 1);
        dimensiones.put("Empleo", (p8 == 2));

        // 7. Educación
        int p9 = parsearEntero(respuestas.get("P9"), 1);
        dimensiones.put("Educación", (p9 == 2));

        // 8. Finanzas
        int p10 = parsearEntero(respuestas.get("P10"), 1);
        dimensiones.put("Finanzas", (p10 == 3 || p10 == 4 || p10 == 5));

        // 9. Seguridad Personal (HITS: 4 a 20)
        int p11 = Math.max(1, Math.min(5, parsearEntero(respuestas.get("P11"), 1)));
        int p12 = Math.max(1, Math.min(5, parsearEntero(respuestas.get("P12"), 1)));
        int p13 = Math.max(1, Math.min(5, parsearEntero(respuestas.get("P13"), 1)));
        int p14 = Math.max(1, Math.min(5, parsearEntero(respuestas.get("P14"), 1)));
        int hits = p11 + p12 + p13 + p14;
        dimensiones.put("Seguridad Personal", hits > 10);

        // 10. Asistencia
        int p15 = parsearEntero(respuestas.get("P15"), 2);
        boolean deseaAsistencia = (p15 == 1);

        // Total de dimensiones con necesidad activa (0 a 9)
        int totalNecesidades = (int) dimensiones.values().stream().filter(Boolean::booleanValue).count();

        // Semáforo Clínico
        NivelRiesgoSocial nivelRiesgo;
        String clasificacion;
        String descripcion;

        if (totalNecesidades >= 4 || hits > 10) {
            nivelRiesgo = NivelRiesgoSocial.ALTO_RIESGO;
            clasificacion = "Alto riesgo social / Alerta de seguridad";
            descripcion = String.format(
                "Alerta clínica: Paciente en situación de alto riesgo social (%d de 9 necesidades identificadas) o resultado positivo en tamizaje de seguridad personal (HITS: %d/20, corte > 10). Se recomienda intervención y vinculación comunitaria prioritaria.",
                totalNecesidades, hits
            );
        } else if (totalNecesidades >= 1) {
            nivelRiesgo = NivelRiesgoSocial.RIESGO_MODERADO;
            clasificacion = "Necesidades sociales moderadas";
            descripcion = String.format(
                "Se identificaron %d necesidades sociales activas que ameritan orientación o apoyo asistencial. Seguridad personal estable sin indicios de violencia (HITS: %d/20).",
                totalNecesidades, hits
            );
        } else {
            nivelRiesgo = NivelRiesgoSocial.SIN_RIESGO;
            clasificacion = "Sin necesidades prioritarias";
            descripcion = String.format(
                "Sin necesidades sociales prioritarias detectadas. Seguridad personal estable sin indicios de violencia (HITS: %d/20).",
                hits
            );
        }

        // Empaquetado binario: 9 bits para necesidades + 5 bits para HITS + 1 bit para asistencia
        long binario = 0L;
        int bitIdx = 0;
        for (boolean conRiesgo : dimensiones.values()) {
            if (conRiesgo) {
                binario |= (1L << bitIdx);
            }
            bitIdx++;
        }
        // HITS (bits 9 a 13)
        binario |= ((long) hits & 0x1F) << 9;
        // Asistencia (bit 14)
        if (deseaAsistencia) {
            binario |= (1L << 14);
        }

        String respuestasJson;
        try {
            respuestasJson = objectMapper.writeValueAsString(respuestas);
        } catch (Exception e) {
            respuestasJson = "{}";
        }

        return new CalculoClinicoAafp(
            totalNecesidades,
            hits,
            deseaAsistencia,
            dimensiones,
            nivelRiesgo,
            clasificacion,
            descripcion,
            binario,
            respuestasJson
        );
    }

    private int parsearEntero(Object valor, int defecto) {
        if (valor == null) return defecto;
        if (valor instanceof Number num) return num.intValue();
        try {
            return Integer.parseInt(valor.toString().trim());
        } catch (NumberFormatException e) {
            return defecto;
        }
    }
}
