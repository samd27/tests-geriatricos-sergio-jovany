package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BarrerasValidatorTest {

    private BarrerasValidator validator;

    @BeforeEach
    void setUp() {
        validator = new BarrerasValidator();
    }

    @Test
    @DisplayName("Falla si falta responder preguntas condicionales de domicilio cuando vivienda no es idónea")
    void testFallaCondicionalDomicilioIncompleto() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        respuestas.add(new RespuestaItemDTO("DOM_ESPACIO_SUFICIENTE", 1, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_ADAPTADA", 0, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_IDONEA", 0, "")); // NO idónea

        TestRequestDTO request = new TestRequestDTO("P-1001", LocalDate.now(), null, respuestas);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
        assertTrue(ex.getMessage().contains("deben responderse las preguntas condicionales DOM_EQUIPAMIENTO_DISP"));
    }

    @Test
    @DisplayName("Falla si se envía una sección no perteneciente al estándar EC0964")
    void testFallaSeccionInvalida() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("SECCION_INVENTADA", 1, "")
        );
        TestRequestDTO request = new TestRequestDTO("P-1001", LocalDate.now(), null, respuestas);

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }
}
