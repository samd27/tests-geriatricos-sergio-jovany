package com.inger.geriatria.norton;

import com.inger.geriatria.norton.domain.NortonCalculator;
import com.inger.geriatria.norton.domain.NortonCriterioEnum;
import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import com.inger.geriatria.norton.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class NortonCalculatorTest {

    private NortonCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new NortonCalculator();
    }

    @Test
    @DisplayName("Puntuación mínima (todos 1) -> 5 puntos y ALTO RIESGO")
    void testPuntuacionMinimaAltoRiesgo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (NortonCriterioEnum criterio : NortonCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(criterio.name(), 1, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, 80, null);

        assertNotNull(preview);
        assertEquals(5, preview.resultado().puntuacionTotal());
        assertEquals("ALTO_RIESGO", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Riesgo alto"));
        assertEquals("CON_RIESGO", preview.resultado().riesgoPorCriterio().get(NortonCriterioEnum.ESTADO_FISICO.name()));
    }

    @Test
    @DisplayName("Puntuación 12 puntos -> ALTO RIESGO (punto de corte <= 12)")
    void testPuntuacionDoceAltoRiesgo() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_FISICO.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_MENTAL.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.ACTIVIDAD.name(), 2, null),
                new RespuestaItemDTO(NortonCriterioEnum.MOVILIDAD.name(), 2, null),
                new RespuestaItemDTO(NortonCriterioEnum.INCONTINENCIA.name(), 2, null)
        ); // Suma = 3 + 3 + 2 + 2 + 2 = 12

        PreviewResponseDTO preview = calculator.calcular(respuestas, 75, null);

        assertEquals(12, preview.resultado().puntuacionTotal());
        assertEquals("ALTO_RIESGO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación 13 a 16 puntos -> RIESGO MODERADO")
    void testPuntuacionTreceADieciseisRiesgoModerado() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_FISICO.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_MENTAL.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.ACTIVIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.MOVILIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.INCONTINENCIA.name(), 3, null)
        ); // Suma = 15

        PreviewResponseDTO preview = calculator.calcular(respuestas, 78, null);

        assertEquals(15, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_MODERADO", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Riesgo moderado"));
    }

    @Test
    @DisplayName("Puntuación 16 puntos exactos -> RIESGO MODERADO")
    void testPuntuacionDieciseisRiesgoModerado() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_FISICO.name(), 4, null),
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_MENTAL.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.ACTIVIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.MOVILIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.INCONTINENCIA.name(), 3, null)
        ); // Suma = 16

        PreviewResponseDTO preview = calculator.calcular(respuestas, 70, null);

        assertEquals(16, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_MODERADO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación 17 puntos -> RIESGO BAJO")
    void testPuntuacionDiecisieteRiesgoBajo() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_FISICO.name(), 4, null),
                new RespuestaItemDTO(NortonCriterioEnum.ESTADO_MENTAL.name(), 4, null),
                new RespuestaItemDTO(NortonCriterioEnum.ACTIVIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.MOVILIDAD.name(), 3, null),
                new RespuestaItemDTO(NortonCriterioEnum.INCONTINENCIA.name(), 3, null)
        ); // Suma = 17

        PreviewResponseDTO preview = calculator.calcular(respuestas, 74, null);

        assertEquals(17, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_BAJO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación máxima (todos 4) -> 20 puntos y RIESGO BAJO")
    void testPuntuacionMaximaRiesgoBajo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (NortonCriterioEnum criterio : NortonCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(criterio.name(), 4, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, 68, null);

        assertEquals(20, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_BAJO", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Riesgo bajo o sin riesgo"));
        assertEquals("SIN_RIESGO", preview.resultado().riesgoPorCriterio().get(NortonCriterioEnum.MOVILIDAD.name()));
    }
}

