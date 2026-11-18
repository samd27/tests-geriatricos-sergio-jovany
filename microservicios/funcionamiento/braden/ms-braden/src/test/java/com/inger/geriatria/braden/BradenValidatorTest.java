package com.inger.geriatria.braden;

import com.inger.geriatria.braden.domain.BradenCriterioEnum;
import com.inger.geriatria.braden.domain.BradenValidator;
import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;
import com.inger.geriatria.braden.dto.request.TestRequestDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BradenValidatorTest {

    private BradenValidator validator;

    @BeforeEach
    void setUp() {
        validator = new BradenValidator();
    }

    @Test
    @DisplayName("Payload válido con 6 criterios debe pasar la validación")
    void testPayloadValido() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (BradenCriterioEnum c : BradenCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(c.name(), 3));
        }

        TestRequestDTO request = new TestRequestDTO("P-001", LocalDate.now(), 78, respuestas, "Evaluación de rutina");
        assertDoesNotThrow(() -> validator.validarPayload(request));
    }

    @Test
    @DisplayName("Falla si falta idPaciente o fecha de creación")
    void testFaltaPacienteOFecha() {
        List<RespuestaItemDTO> respuestas = List.of(new RespuestaItemDTO("CRITERIO_1", 1));

        assertThrows(IllegalArgumentException.class, () ->
                validator.validarPayload(new TestRequestDTO("", LocalDate.now(), 70, respuestas, null))
        );

        assertThrows(IllegalArgumentException.class, () ->
                validator.validarPayload(new TestRequestDTO("P-001", null, 70, respuestas, null))
        );
    }

    @Test
    @DisplayName("Falla si la cantidad de respuestas es distinta de 6")
    void testCantidadRespuestasIncorrecta() {
        List<RespuestaItemDTO> pocas = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 1),
                new RespuestaItemDTO(BradenCriterioEnum.EXPOSICION_HUMEDAD.name(), 2)
        );

        assertThrows(IllegalArgumentException.class, () ->
                validator.validarPayload(new TestRequestDTO("P-001", LocalDate.now(), 70, pocas, null))
        );
    }

    @Test
    @DisplayName("Falla si algún criterio tiene valor fuera de rango 1..4")
    void testValorFueraDeRango() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (BradenCriterioEnum c : BradenCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(c.name(), 3));
        }
        // Alterar uno a 5
        respuestas.set(0, new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 5));

        assertThrows(IllegalArgumentException.class, () ->
                validator.validarPayload(new TestRequestDTO("P-001", LocalDate.now(), 70, respuestas, null))
        );
    }

    @Test
    @DisplayName("Falla si roce y peligro de lesiones excede el límite clínico de 3 puntos")
    void testRoceValorMaximoTres() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (BradenCriterioEnum c : BradenCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(c.name(), 3));
        }
        // Asignar 4 al criterio ROCE_PELIGRO_LESIONES
        respuestas.set(5, new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 4));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                validator.validarPayload(new TestRequestDTO("P-001", LocalDate.now(), 70, respuestas, null))
        );
        assertTrue(ex.getMessage().contains("entre 1 y 3"));
    }
}
