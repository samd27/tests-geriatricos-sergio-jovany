package com.inger.geriatria.mna.domain;

import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MnaCalculatorTest {

    private final MnaCalculator calculator = new MnaCalculator();

    @Test
    @DisplayName("Debe clasificar como NORMAL (14 puntos) con respuestas maximas y F1 (IMC >= 23)")
    void testEstadoNutricionalNormalF1() {
        // A=2, B=3, C=2, D=2, E=2 -> Subtotal 11
        // F1: Peso 70kg, Talla 1.65m -> IMC ~ 25.7 (>= 23 -> 3 puntos) -> Total 14 puntos
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ITEM_A", 2, ""),
                new RespuestaItemDTO("ITEM_B", 3, ""),
                new RespuestaItemDTO("ITEM_C", 2, ""),
                new RespuestaItemDTO("ITEM_D", 2, ""),
                new RespuestaItemDTO("ITEM_E", 2, "")
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, "F1_IMC", 70.0, 1.65, null, "Paciente bien nutrido");

        assertEquals(14, preview.resultado().puntuacionTotal());
        assertEquals("NORMAL", preview.resultado().categoriaNutricional());
        assertEquals(3, preview.resultado().puntajeF());
        assertNotNull(preview.resultado().imc());
        assertTrue(preview.resultado().imc() >= 23.0);
        assertTrue(preview.interpretacion().contains("normal"));
    }

    @Test
    @DisplayName("Debe clasificar como NORMAL con F2 (Pantorrilla >= 31 cm)")
    void testEstadoNutricionalNormalF2() {
        // A=2, B=2, C=2, D=2, E=2 -> Subtotal 10
        // F2: Circunferencia 33.0 cm -> 3 puntos -> Total 13 puntos
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ITEM_A", 2, ""),
                new RespuestaItemDTO("ITEM_B", 2, ""),
                new RespuestaItemDTO("ITEM_C", 2, ""),
                new RespuestaItemDTO("ITEM_D", 2, ""),
                new RespuestaItemDTO("ITEM_E", 2, "")
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, "F2_PANTORRILLA", null, null, 33.0, null);

        assertEquals(13, preview.resultado().puntuacionTotal());
        assertEquals("NORMAL", preview.resultado().categoriaNutricional());
        assertEquals(3, preview.resultado().puntajeF());
        assertEquals("F2_PANTORRILLA", preview.resultado().tipoF());
    }

    @Test
    @DisplayName("Debe clasificar como RIESGO_DESNUTRICION (8 a 11 puntos)")
    void testRiesgoDesnutricion() {
        // A=1, B=1, C=1, D=2, E=1 -> Subtotal 6
        // F2: Circunferencia 32.0 cm -> 3 puntos -> Total 9 puntos
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ITEM_A", 1, ""),
                new RespuestaItemDTO("ITEM_B", 1, ""),
                new RespuestaItemDTO("ITEM_C", 1, ""),
                new RespuestaItemDTO("ITEM_D", 2, ""),
                new RespuestaItemDTO("ITEM_E", 1, "")
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, "F2_PANTORRILLA", null, null, 32.0, null);

        assertEquals(9, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_DESNUTRICION", preview.resultado().categoriaNutricional());
        assertTrue(preview.interpretacion().contains("Riesgo"));
    }

    @Test
    @DisplayName("Debe clasificar como DESNUTRICION (0 a 7 puntos) con IMC < 19")
    void testDesnutricion() {
        // A=0, B=0, C=0, D=0, E=0 -> Subtotal 0
        // F1: Peso 45kg, Talla 1.65m -> IMC ~ 16.5 (< 19 -> 0 puntos) -> Total 0 puntos
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ITEM_A", 0, ""),
                new RespuestaItemDTO("ITEM_B", 0, ""),
                new RespuestaItemDTO("ITEM_C", 0, ""),
                new RespuestaItemDTO("ITEM_D", 0, ""),
                new RespuestaItemDTO("ITEM_E", 0, "")
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, "F1_IMC", 45.0, 1.65, null, null);

        assertEquals(0, preview.resultado().puntuacionTotal());
        assertEquals("DESNUTRICION", preview.resultado().categoriaNutricional());
        assertEquals(0, preview.resultado().puntajeF());
        assertTrue(preview.interpretacion().contains("Desnutrición"));
    }

    @Test
    @DisplayName("Debe asignar 0 puntos a F2 si circunferencia es menor a 31 cm")
    void testF2MenorA31cm() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ITEM_A", 1, ""),
                new RespuestaItemDTO("ITEM_B", 1, ""),
                new RespuestaItemDTO("ITEM_C", 1, ""),
                new RespuestaItemDTO("ITEM_D", 0, ""),
                new RespuestaItemDTO("ITEM_E", 1, "")
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, "F2_PANTORRILLA", null, null, 28.5, null);

        assertEquals(0, preview.resultado().puntajeF());
        assertEquals(4, preview.resultado().puntuacionTotal());
        assertEquals("DESNUTRICION", preview.resultado().categoriaNutricional());
    }
}

