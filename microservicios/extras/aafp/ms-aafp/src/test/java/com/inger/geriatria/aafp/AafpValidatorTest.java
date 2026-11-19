package com.inger.geriatria.aafp;

import com.inger.geriatria.aafp.domain.AafpValidator;
import com.inger.geriatria.aafp.dto.request.AafpRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AafpValidatorTest {

    private AafpValidator validator;

    @BeforeEach
    void setUp() {
        validator = new AafpValidator();
    }

    @Test
    void testValidacionExitosa() {
        AafpRequestDTO dto = new AafpRequestDTO(
                "P-001",
                "G-010",
                75,
                "Observaciones normales",
                Map.of("P1", 3)
        );
        assertDoesNotThrow(() -> validator.validar(dto));
    }

    @Test
    void testIdPacienteVacioLanzaExcepcion() {
        AafpRequestDTO dto = new AafpRequestDTO(
                "",
                "G-010",
                75,
                null,
                Map.of("P1", 3)
        );
        assertThrows(IllegalArgumentException.class, () -> validator.validar(dto));
    }

    @Test
    void testRespuestasNulasLanzaExcepcion() {
        AafpRequestDTO dto = new AafpRequestDTO(
                "P-001",
                "G-010",
                75,
                null,
                null
        );
        assertThrows(IllegalArgumentException.class, () -> validator.validar(dto));
    }
}
