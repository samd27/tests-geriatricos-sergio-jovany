package com.inger.geriatria.frail;

import com.inger.geriatria.frail.domain.FrailCalculator;
import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;
import com.inger.geriatria.frail.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FrailCalculatorTest {

    private FrailCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new FrailCalculator();
    }

    @Test
    @DisplayName("Caso 1: Sin fragilidad / Robustez (0 puntos)")
    void testCasoRobustez() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("FATIGA", 5),       // Nada de tiempo -> 0 pts
                new RespuestaItemDTO("RESISTENCIA", 0),  // No dificultad -> 0 pts
                new RespuestaItemDTO("AEROBICA", 0),     // No dificultad -> 0 pts
                new RespuestaItemDTO("ENFERMEDADES", 2), // 2 enfermedades (<5) -> 0 pts
                new RespuestaItemDTO("PERDIDA_PESO", 0)  // No pérdida -> 0 pts
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 75, "Paciente sano");

        assertNotNull(preview);
        assertEquals(0, preview.resultado().puntuacionTotal());
        assertEquals("ROBUSTEZ", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Sin fragilidad o robustez"));
        assertEquals("SIN_RIESGO", preview.resultado().riesgoPorCriterio().get("FATIGA"));
    }

    @Test
    @DisplayName("Caso 2: Probable pre-fragilidad (1 a 2 puntos)")
    void testCasoPrefragilidad() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("FATIGA", 2),       // La mayor parte del tiempo -> 1 pt
                new RespuestaItemDTO("RESISTENCIA", 1),  // Dificultad para subir 10 escalones -> 1 pt
                new RespuestaItemDTO("AEROBICA", 0),     // No dificultad -> 0 pts
                new RespuestaItemDTO("ENFERMEDADES", 3), // 3 enfermedades (<5) -> 0 pts
                new RespuestaItemDTO("PERDIDA_PESO", 0)  // No pérdida -> 0 pts
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 80, "Pre-fragil");

        assertEquals(2, preview.resultado().puntuacionTotal());
        assertEquals("PROBABLE_PREFRAGILIDAD", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Probable pre-fragilidad"));
        assertEquals("CON_RIESGO", preview.resultado().riesgoPorCriterio().get("FATIGA"));
        assertEquals("CON_RIESGO", preview.resultado().riesgoPorCriterio().get("RESISTENCIA"));
        assertEquals("SIN_RIESGO", preview.resultado().riesgoPorCriterio().get("AEROBICA"));
    }

    @Test
    @DisplayName("Caso 3: Probable fragilidad (3 a 5 puntos)")
    void testCasoFragilidad() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("FATIGA", 1),       // Todo el tiempo -> 1 pt
                new RespuestaItemDTO("RESISTENCIA", 1),  // Sí dificultad -> 1 pt
                new RespuestaItemDTO("AEROBICA", 1),     // Sí dificultad -> 1 pt
                new RespuestaItemDTO("ENFERMEDADES", 6), // 6 enfermedades (>=5) -> 1 pt
                new RespuestaItemDTO("PERDIDA_PESO", 1)  // Pérdida peso >=5% -> 1 pt
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 82, "Fragilidad confirmada");

        assertEquals(5, preview.resultado().puntuacionTotal());
        assertEquals("PROBABLE_FRAGILIDAD", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Probable fragilidad"));
    }

    @Test
    @DisplayName("Caso 4: Manejo de respuestas con alias y valores dicotómicos")
    void testAliasYDicotomicos() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("FATIGUE", 1),         // Alias en inglés -> 1 pt
                new RespuestaItemDTO("RESISTANCE", 0),      // Alias en inglés -> 0 pts
                new RespuestaItemDTO("AEROBIC", 1),         // Alias en inglés -> 1 pt
                new RespuestaItemDTO("ILLNESSES", 1),       // Dicotomico 1 -> 1 pt
                new RespuestaItemDTO("LOSS_OF_WEIGHT", 1)   // Dicotomico 1 -> 1 pt
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 79, null);

        assertEquals(4, preview.resultado().puntuacionTotal());
        assertEquals("PROBABLE_FRAGILIDAD", preview.resultado().nivelRiesgo());
    }
}

