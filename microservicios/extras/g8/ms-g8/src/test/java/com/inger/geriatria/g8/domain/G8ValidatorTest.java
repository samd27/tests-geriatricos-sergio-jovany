package com.inger.geriatria.g8.domain;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class G8ValidatorTest {

    private G8Validator validator;

    @BeforeEach
    void setUp() {
        validator = new G8Validator();
    }

    @Test
    @DisplayName("Validador G8: Todas las 8 preguntas válidas pasan exitosamente")
    void testValidacionExitosa() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 1);
        respuestas.put("p2_ingesta", 2);
        respuestas.put("p3_peso", 3);
        respuestas.put("p4_movilidad", 2);
        respuestas.put("p5_neuropsicologico", 2);
        respuestas.put("p6_imc", 2);
        respuestas.put("p7_medicamentos", 1);
        respuestas.put("p8_autopercepcion", 0.5);

        assertDoesNotThrow(() -> validator.validar(respuestas));
    }

    @Test
    @DisplayName("Validador G8: Faltan preguntas obligatorias -> Lanza IllegalArgumentException")
    void testPreguntaFaltante() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 1);
        // Falta p2..p8

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validar(respuestas));
        assertTrue(ex.getMessage().contains("Falta responder el reactivo obligatorio"));
    }

    @Test
    @DisplayName("Validador G8: Valor fuera de rango permitido -> Lanza IllegalArgumentException")
    void testValorFueraDeRango() {
        Map<String, Object> respuestas = new HashMap<>();
        respuestas.put("p1_edad", 1);
        respuestas.put("p2_ingesta", 2);
        respuestas.put("p3_peso", 3);
        respuestas.put("p4_movilidad", 2);
        respuestas.put("p5_neuropsicologico", 2);
        respuestas.put("p6_imc", 2);
        respuestas.put("p7_medicamentos", 1);
        respuestas.put("p8_autopercepcion", 3.5); // Inválido: solo 0.0, 0.5, 1.0, 2.0

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validar(respuestas));
        assertTrue(ex.getMessage().contains("Valor fuera de rango"));
    }
}
