package com.inger.geriatria.diazveiga;

import com.inger.geriatria.diazveiga.domain.DiazVeigaValidator;
import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import com.inger.geriatria.diazveiga.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DiazVeigaValidatorTest {

    private DiazVeigaValidator validator;

    @BeforeEach
    void setUp() {
        validator = new DiazVeigaValidator();
    }

    @Test
    @DisplayName("Acepta evaluación válida con una red activa (Amigos) y las demás inactivas en 0")
    void testPayloadValidoCondicional() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                75,
                null,
                List.of(
                        new RespuestaItemDTO("P1", 2, null), // Soltero/a -> Cónyuge inactivo
                        new RespuestaItemDTO("P2", 2, null), // No hijos
                        new RespuestaItemDTO("P3", 2, null), // No parientes
                        new RespuestaItemDTO("P4", 1, null), // Sí amigos -> P14, P15, P16 obligatorios
                        new RespuestaItemDTO("P14", 3, null),
                        new RespuestaItemDTO("P15", 1, null),
                        new RespuestaItemDTO("P16", 3, null)
                )
        );

        assertDoesNotThrow(() -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Rechaza evaluación si falta el subbloque de una red marcada como activa")
    void testRechazaRedActivaIncompleta() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                75,
                null,
                List.of(
                        new RespuestaItemDTO("P1", 1, null), // Casado/a -> exige P5, P6, P7
                        new RespuestaItemDTO("P2", 2, null),
                        new RespuestaItemDTO("P3", 2, null),
                        new RespuestaItemDTO("P4", 2, null)
                )
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("Cónyuge"));
    }

    @Test
    @DisplayName("Rechaza valor 3 para Tipo de Apoyo ya que el Anexo 24 solo admite a=1 o b=2")
    void testRechazaTipoApoyoFueraDeRango() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                75,
                null,
                List.of(
                        new RespuestaItemDTO("P1", 1, null),
                        new RespuestaItemDTO("P2", 2, null),
                        new RespuestaItemDTO("P3", 2, null),
                        new RespuestaItemDTO("P4", 2, null),
                        new RespuestaItemDTO("P5", 3, null),
                        new RespuestaItemDTO("P6", 3, null), // Inválido (máximo 2)
                        new RespuestaItemDTO("P7", 3, null)
                )
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
    }
}

