package com.inger.geriatria.mna.domain;

import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MnaValidatorTest {

    private final MnaValidator validator = new MnaValidator();

    @Test
    @DisplayName("Debe aceptar una solicitud valida con F1")
    void testValidarSolicitudValidaF1() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                "F1_IMC",
                70.0,
                1.65,
                null,
                "Sin observaciones",
                List.of(
                        new RespuestaItemDTO("ITEM_A", 2, ""),
                        new RespuestaItemDTO("ITEM_B", 3, ""),
                        new RespuestaItemDTO("ITEM_C", 2, ""),
                        new RespuestaItemDTO("ITEM_D", 2, ""),
                        new RespuestaItemDTO("ITEM_E", 2, "")
                )
        );

        assertDoesNotThrow(() -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe aceptar una solicitud valida con F2")
    void testValidarSolicitudValidaF2() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                "F2_PANTORRILLA",
                null,
                null,
                32.5,
                "",
                List.of(
                        new RespuestaItemDTO("ITEM_A", 1, ""),
                        new RespuestaItemDTO("ITEM_B", 2, ""),
                        new RespuestaItemDTO("ITEM_C", 1, ""),
                        new RespuestaItemDTO("ITEM_D", 2, ""),
                        new RespuestaItemDTO("ITEM_E", 1, "")
                )
        );

        assertDoesNotThrow(() -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar solicitud con idPaciente vacio")
    void testRechazaIdPacienteVacio() {
        TestRequestDTO request = new TestRequestDTO(
                "",
                LocalDate.now(),
                "F1_IMC",
                70.0,
                1.65,
                null,
                "",
                List.of(new RespuestaItemDTO("ITEM_A", 2, ""))
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar puntuacion de ITEM_A fuera de rango (> 2)")
    void testRechazaItemAFueraDeRango() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                "F1_IMC",
                70.0,
                1.65,
                null,
                "",
                List.of(new RespuestaItemDTO("ITEM_A", 5, ""))
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar peso inverosimil")
    void testRechazaPesoInvalido() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                "F1_IMC",
                500.0, // Peso inválido > 350kg
                1.65,
                null,
                "",
                List.of(new RespuestaItemDTO("ITEM_A", 2, ""))
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }
}

