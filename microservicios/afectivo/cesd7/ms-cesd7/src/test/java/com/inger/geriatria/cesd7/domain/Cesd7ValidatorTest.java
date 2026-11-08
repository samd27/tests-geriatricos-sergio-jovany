package com.inger.geriatria.cesd7.domain;

import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import com.inger.geriatria.cesd7.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Pruebas Unitarias para Cesd7Validator")
class Cesd7ValidatorTest {

    private Cesd7Validator validator;

    @BeforeEach
    void setUp() {
        validator = new Cesd7Validator();
    }

    private List<RespuestaItemDTO> crear7RespuestasValidas() {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            lista.add(new RespuestaItemDTO("ITEM_" + i, 1, "Nota " + i));
        }
        return lista;
    }

    @Test
    @DisplayName("Debe validar exitosamente un payload correcto")
    void testPayloadValido() {
        TestRequestDTO request = new TestRequestDTO(
                "P-100",
                LocalDate.now(),
                "Observacion clinica normal",
                crear7RespuestasValidas()
        );

        assertDoesNotThrow(() -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Debe fallar cuando faltan reactivos (menos de 7)")
    void testFaltanReactivos() {
        List<RespuestaItemDTO> incompletas = List.of(
                new RespuestaItemDTO("ITEM_1", 1, null),
                new RespuestaItemDTO("ITEM_2", 1, null)
        );

        TestRequestDTO request = new TestRequestDTO(
                "P-100",
                LocalDate.now(),
                null,
                incompletas
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("requiere exactamente 7 reactivos"));
    }

    @Test
    @DisplayName("Debe fallar si hay reactivos duplicados")
    void testReactivoDuplicado() {
        List<RespuestaItemDTO> duplicadas = List.of(
                new RespuestaItemDTO("ITEM_1", 1, null),
                new RespuestaItemDTO("ITEM_1", 2, null),
                new RespuestaItemDTO("ITEM_2", 0, null),
                new RespuestaItemDTO("ITEM_3", 0, null),
                new RespuestaItemDTO("ITEM_4", 0, null),
                new RespuestaItemDTO("ITEM_5", 0, null),
                new RespuestaItemDTO("ITEM_6", 0, null)
        );

        TestRequestDTO request = new TestRequestDTO("P-100", LocalDate.now(), null, duplicadas);
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("duplicado"));
    }

    @Test
    @DisplayName("Debe fallar si el valor de respuesta esta fuera de rango [0, 3]")
    void testValorFueraDeRango() {
        List<RespuestaItemDTO> invalidas = new ArrayList<>();
        for (int i = 1; i <= 6; i++) {
            invalidas.add(new RespuestaItemDTO("ITEM_" + i, 1, null));
        }
        invalidas.add(new RespuestaItemDTO("ITEM_7", 4, null)); // 4 es inválido

        TestRequestDTO request = new TestRequestDTO("P-100", LocalDate.now(), null, invalidas);
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("es invalido"));
    }

    @Test
    @DisplayName("Debe fallar si el idPaciente esta vacio")
    void testPacienteVacio() {
        TestRequestDTO request = new TestRequestDTO(" ", LocalDate.now(), null, crear7RespuestasValidas());
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
        assertTrue(ex.getMessage().contains("idPaciente"));
    }
}

