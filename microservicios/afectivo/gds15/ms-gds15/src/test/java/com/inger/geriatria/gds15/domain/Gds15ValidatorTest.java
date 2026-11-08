package com.inger.geriatria.gds15.domain;

import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class Gds15ValidatorTest {

    private final Gds15Validator validator = new Gds15Validator();

    private List<RespuestaItemDTO> crearRespuestasValidas() {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            lista.add(new RespuestaItemDTO(item.name(), 0, null));
        }
        return lista;
    }

    @Test
    @DisplayName("Debe validar exitosamente un request completo con 15 respuestas válidas")
    void testValidacionExitosa() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                "Observación general válida",
                crearRespuestasValidas()
        );

        assertDoesNotThrow(() -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar request nulo o sin paciente")
    void testRechazaRequestInvalido() {
        assertThrows(IllegalArgumentException.class, () -> validator.validar(null));

        TestRequestDTO sinPaciente = new TestRequestDTO(
                "   ",
                LocalDate.now(),
                null,
                crearRespuestasValidas()
        );
        assertThrows(IllegalArgumentException.class, () -> validator.validar(sinPaciente));
    }

    @Test
    @DisplayName("Debe rechazar si la lista de respuestas tiene menos de 15 ítems")
    void testRechazaRespuestasIncompletas() {
        List<RespuestaItemDTO> incompletas = crearRespuestasValidas().subList(0, 14);
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                null,
                incompletas
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar valores distintos de 0 o 1")
    void testRechazaValoresFueraDeRango() {
        List<RespuestaItemDTO> respuestas = crearRespuestasValidas();
        respuestas.set(0, new RespuestaItemDTO("ITEM_1", 2, null)); // 2 no es válido

        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                null,
                respuestas
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }

    @Test
    @DisplayName("Debe rechazar ítems desconocidos")
    void testRechazaItemDesconocido() {
        List<RespuestaItemDTO> respuestas = crearRespuestasValidas();
        respuestas.set(0, new RespuestaItemDTO("ITEM_INEXISTENTE", 1, null));

        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                null,
                respuestas
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validar(request));
    }
}

