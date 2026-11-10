package com.inger.geriatria.norton;

import com.inger.geriatria.norton.domain.NortonCriterioEnum;
import com.inger.geriatria.norton.domain.NortonValidator;
import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import com.inger.geriatria.norton.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class NortonValidatorTest {

    private NortonValidator validator;

    @BeforeEach
    void setUp() {
        validator = new NortonValidator();
    }

    private List<RespuestaItemDTO> crearRespuestasValidas() {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (NortonCriterioEnum c : NortonCriterioEnum.values()) {
            lista.add(new RespuestaItemDTO(c.name(), 3, null));
        }
        return lista;
    }

    @Test
    @DisplayName("Payload válido de Norton pasa validación sin errores")
    void testPayloadValido() {
        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                crearRespuestasValidas(),
                "Observación clínica de prueba"
        );

        assertDoesNotThrow(() -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Rechaza solicitud si idPaciente está vacío")
    void testRechazaIdPacienteVacio() {
        TestRequestDTO request = new TestRequestDTO(
                "",
                LocalDate.now(),
                78,
                crearRespuestasValidas(),
                null
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Rechaza solicitud si no contiene exactamente 5 criterios")
    void testRechazaNumeroIncompletoCriterios() {
        List<RespuestaItemDTO> incompletas = List.of(
                new RespuestaItemDTO("ESTADO_FISICO", 3, null),
                new RespuestaItemDTO("ESTADO_MENTAL", 3, null),
                new RespuestaItemDTO("ACTIVIDAD", 3, null),
                new RespuestaItemDTO("MOVILIDAD", 3, null)
        ); // Falta INCONTINENCIA (4 en vez de 5)

        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                incompletas,
                null
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Rechaza criterios con valores fuera del rango 1 a 4")
    void testRechazaValorFueraDeRango() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ESTADO_FISICO", 5, null), // Inválido: 5
                new RespuestaItemDTO("ESTADO_MENTAL", 3, null),
                new RespuestaItemDTO("ACTIVIDAD", 3, null),
                new RespuestaItemDTO("MOVILIDAD", 3, null),
                new RespuestaItemDTO("INCONTINENCIA", 3, null)
        );

        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                respuestas,
                null
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Rechaza criterios duplicados en la lista de respuestas")
    void testRechazaCriterioDuplicado() {
        List<RespuestaItemDTO> duplicadas = List.of(
                new RespuestaItemDTO("ESTADO_FISICO", 3, null),
                new RespuestaItemDTO("ESTADO_FISICO", 4, null), // Duplicado
                new RespuestaItemDTO("ACTIVIDAD", 3, null),
                new RespuestaItemDTO("MOVILIDAD", 3, null),
                new RespuestaItemDTO("INCONTINENCIA", 3, null)
        );

        TestRequestDTO request = new TestRequestDTO(
                "P-001",
                LocalDate.now(),
                78,
                duplicadas,
                null
        );

        assertThrows(IllegalArgumentException.class, () -> validator.validarPayload(request));
    }
}

