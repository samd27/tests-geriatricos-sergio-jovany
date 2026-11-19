package com.inger.geriatria.aafp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.aafp.domain.AafpCalculator;
import com.inger.geriatria.aafp.domain.CalculoClinicoAafp;
import com.inger.geriatria.aafp.domain.NivelRiesgoSocial;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AafpCalculatorTest {

    private AafpCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new AafpCalculator(new ObjectMapper());
    }

    @Test
    void testCasoSinNecesidades() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("P1", 3); // Tengo vivienda
        respuestas.put("P2", List.of("NINGUNA"));
        respuestas.put("P3", 3); // Nunca
        respuestas.put("P4", 3); // Nunca
        respuestas.put("P5", List.of("NO"));
        respuestas.put("P6", 2); // No cortaron
        respuestas.put("P7", 3); // No aplica
        respuestas.put("P8", 1); // Sí empleo
        respuestas.put("P9", 1); // Sí educación
        respuestas.put("P10", 1); // Nunca falta dinero
        respuestas.put("P11", 1); // HITS 1
        respuestas.put("P12", 1); // HITS 1
        respuestas.put("P13", 1); // HITS 1
        respuestas.put("P14", 1); // HITS 1
        respuestas.put("P15", 2); // No desea asistencia

        CalculoClinicoAafp calculo = calculator.calcular(respuestas);

        assertEquals(0, calculo.totalNecesidadesSociales());
        assertEquals(4, calculo.puntuacionHits());
        assertFalse(calculo.deseaAsistencia());
        assertEquals(NivelRiesgoSocial.SIN_RIESGO, calculo.nivelRiesgo());
    }

    @Test
    void testCasoRiesgoModerado() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("P1", 3);
        respuestas.put("P2", List.of("NINGUNA"));
        respuestas.put("P3", 1); // Preocupación alimento (Necesidad #1)
        respuestas.put("P4", 3);
        respuestas.put("P5", List.of("NO"));
        respuestas.put("P6", 2);
        respuestas.put("P7", 3);
        respuestas.put("P8", 1);
        respuestas.put("P9", 1);
        respuestas.put("P10", 3); // A veces falta dinero (Necesidad #2)
        respuestas.put("P11", 1);
        respuestas.put("P12", 1);
        respuestas.put("P13", 1);
        respuestas.put("P14", 1);
        respuestas.put("P15", 1); // Sí desea asistencia

        CalculoClinicoAafp calculo = calculator.calcular(respuestas);

        assertEquals(2, calculo.totalNecesidadesSociales());
        assertEquals(4, calculo.puntuacionHits());
        assertTrue(calculo.deseaAsistencia());
        assertEquals(NivelRiesgoSocial.RIESGO_MODERADO, calculo.nivelRiesgo());
    }

    @Test
    void testCasoAltoRiesgoPorHitsViolencia() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("P1", 3);
        respuestas.put("P2", List.of("NINGUNA"));
        respuestas.put("P3", 3);
        respuestas.put("P4", 3);
        respuestas.put("P5", List.of("NO"));
        respuestas.put("P6", 2);
        respuestas.put("P7", 3);
        respuestas.put("P8", 1);
        respuestas.put("P9", 1);
        respuestas.put("P10", 1);
        respuestas.put("P11", 3); // 3
        respuestas.put("P12", 3); // 3
        respuestas.put("P13", 3); // 3
        respuestas.put("P14", 3); // 3 -> HITS = 12 (> 10)
        respuestas.put("P15", 1);

        CalculoClinicoAafp calculo = calculator.calcular(respuestas);

        assertEquals(1, calculo.totalNecesidadesSociales()); // Seguridad personal positiva
        assertEquals(12, calculo.puntuacionHits());
        assertEquals(NivelRiesgoSocial.ALTO_RIESGO, calculo.nivelRiesgo());
    }

    @Test
    void testCasoAltoRiesgoPorMultiplesNecesidades() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("P1", 1); // Vivienda (#1)
        respuestas.put("P2", List.of("PLAGAS", "MOHO"));
        respuestas.put("P3", 1); // Alimentos (#2)
        respuestas.put("P4", 1);
        respuestas.put("P5", List.of("MEDICO")); // Transporte (#3)
        respuestas.put("P6", 1); // Servicios (#4)
        respuestas.put("P7", 2);
        respuestas.put("P8", 2); // Empleo (#5)
        respuestas.put("P9", 2); // Educación (#6)
        respuestas.put("P10", 5); // Finanzas (#7)
        respuestas.put("P11", 1);
        respuestas.put("P12", 1);
        respuestas.put("P13", 1);
        respuestas.put("P14", 1); // HITS = 4
        respuestas.put("P15", 1);

        CalculoClinicoAafp calculo = calculator.calcular(respuestas);

        assertTrue(calculo.totalNecesidadesSociales() >= 4);
        assertEquals(NivelRiesgoSocial.ALTO_RIESGO, calculo.nivelRiesgo());
    }
}
