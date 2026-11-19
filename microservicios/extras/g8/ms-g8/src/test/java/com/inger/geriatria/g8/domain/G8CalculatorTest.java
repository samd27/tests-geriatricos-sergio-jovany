package com.inger.geriatria.g8.domain;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class G8CalculatorTest {

    private G8Calculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new G8Calculator();
    }

    @Test
    @DisplayName("G8: Puntaje máximo de 17.0 puntos -> No vulnerable")
    void testPuntajeMaximoNoVulnerable() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 2); // 2
        respuestas.put("p2_ingesta", 2); // 2
        respuestas.put("p3_peso", 3); // 3
        respuestas.put("p4_movilidad", 2); // 2
        respuestas.put("p5_neuropsicologico", 2); // 2
        respuestas.put("p6_imc", 3); // 3
        respuestas.put("p7_medicamentos", 1); // 1
        respuestas.put("p8_autopercepcion", 2.0); // 2.0

        CalculoClinicoG8 calculo = calculator.calcular(respuestas);

        assertEquals(17.0, calculo.puntuacionTotal());
        assertFalse(calculo.vulnerable());
        assertEquals(NivelRiesgoG8.NO_VULNERABLE, calculo.nivelRiesgo());
        assertFalse(calculo.requiereVgiCompleta());
        assertEquals("No vulnerable", calculo.clasificacionClinica());
    }

    @Test
    @DisplayName("G8: Puntaje de 14.0 puntos en el límite -> Vulnerable (Requiere VGI)")
    void testCorteExacto14Vulnerable() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 1); // 1
        respuestas.put("p2_ingesta", 2); // 2
        respuestas.put("p3_peso", 3); // 3
        respuestas.put("p4_movilidad", 2); // 2
        respuestas.put("p5_neuropsicologico", 2); // 2
        respuestas.put("p6_imc", 2); // 2
        respuestas.put("p7_medicamentos", 1); // 1
        respuestas.put("p8_autopercepcion", 1.0); // 1.0
        // Suma: 1+2+3+2+2+2+1+1 = 14.0

        CalculoClinicoG8 calculo = calculator.calcular(respuestas);

        assertEquals(14.0, calculo.puntuacionTotal());
        assertTrue(calculo.vulnerable());
        assertEquals(NivelRiesgoG8.VULNERABLE, calculo.nivelRiesgo());
        assertTrue(calculo.requiereVgiCompleta());
    }

    @Test
    @DisplayName("G8: Puntaje con decimal 0.5 (ej. 14.5) -> No vulnerable")
    void testPuntajeConDecimal14Punto5NoVulnerable() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 2); // 2
        respuestas.put("p2_ingesta", 2); // 2
        respuestas.put("p3_peso", 2); // 2
        respuestas.put("p4_movilidad", 2); // 2
        respuestas.put("p5_neuropsicologico", 2); // 2
        respuestas.put("p6_imc", 3); // 3
        respuestas.put("p7_medicamentos", 1); // 1
        respuestas.put("p8_autopercepcion", 0.5); // 0.5
        // Suma: 2+2+2+2+2+3+1+0.5 = 14.5

        CalculoClinicoG8 calculo = calculator.calcular(respuestas);

        assertEquals(14.5, calculo.puntuacionTotal());
        assertFalse(calculo.vulnerable());
        assertEquals(NivelRiesgoG8.NO_VULNERABLE, calculo.nivelRiesgo());
    }

    @Test
    @DisplayName("G8: Puntaje mínimo de 0.0 puntos -> Vulnerable severo")
    void testPuntajeMinimo0Vulnerable() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 0);
        respuestas.put("p2_ingesta", 0);
        respuestas.put("p3_peso", 0);
        respuestas.put("p4_movilidad", 0);
        respuestas.put("p5_neuropsicologico", 0);
        respuestas.put("p6_imc", 0);
        respuestas.put("p7_medicamentos", 0);
        respuestas.put("p8_autopercepcion", 0.0);

        CalculoClinicoG8 calculo = calculator.calcular(respuestas);

        assertEquals(0.0, calculo.puntuacionTotal());
        assertTrue(calculo.vulnerable());
        assertEquals(NivelRiesgoG8.VULNERABLE, calculo.nivelRiesgo());
    }
}
