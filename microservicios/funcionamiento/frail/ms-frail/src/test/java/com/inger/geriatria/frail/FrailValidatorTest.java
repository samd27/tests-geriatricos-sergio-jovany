package com.inger.geriatria.frail;

import com.inger.geriatria.frail.domain.FrailValidator;
import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;
import com.inger.geriatria.frail.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FrailValidatorTest {

    private FrailValidator validator;

    @BeforeEach
    void setUp() {
        validator = new FrailValidator();
    }

    @Test
    @DisplayName("Debe aceptar payload valido con exactamente 5 criterios")
    void testPayloadValido() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                "Observacion de prueba",
                List.of(
                        new RespuestaItemDTO("FATIGA", 3),
                        new RespuestaItemDTO("RESISTENCIA", 1),
                        new RespuestaItemDTO("AEROBICA", 0),
                        new RespuestaItemDTO("ENFERMEDADES", 4),
                        new RespuestaItemDTO("PERDIDA_PESO", 1)
                )
        );

        assertDoesNotThrow(() -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Debe rechazar payload si faltan criterios o número distinto de 5")
    void testPayloadIncompleto() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                null,
                List.of(
                        new RespuestaItemDTO("FATIGA", 3),
                        new RespuestaItemDTO("RESISTENCIA", 1)
                )
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("exactamente 5 criterios"));
    }

    @Test
    @DisplayName("Debe rechazar criterios duplicados")
    void testCriterioDuplicado() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                null,
                List.of(
                        new RespuestaItemDTO("FATIGA", 3),
                        new RespuestaItemDTO("FATIGA", 1),
                        new RespuestaItemDTO("RESISTENCIA", 0),
                        new RespuestaItemDTO("AEROBICA", 0),
                        new RespuestaItemDTO("ENFERMEDADES", 2)
                )
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("duplicado"));
    }

    @Test
    @DisplayName("Debe rechazar valores fuera de rango")
    void testValorFueraDeRango() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                null,
                List.of(
                        new RespuestaItemDTO("FATIGA", 9), // Fatiga debe ser 0-5
                        new RespuestaItemDTO("RESISTENCIA", 0),
                        new RespuestaItemDTO("AEROBICA", 0),
                        new RespuestaItemDTO("ENFERMEDADES", 2),
                        new RespuestaItemDTO("PERDIDA_PESO", 0)
                )
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("entre 0 y 5"));
    }
}

