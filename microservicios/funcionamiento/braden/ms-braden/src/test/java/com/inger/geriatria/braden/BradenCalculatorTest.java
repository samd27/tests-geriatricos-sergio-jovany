package com.inger.geriatria.braden;

import com.inger.geriatria.braden.domain.BradenCalculator;
import com.inger.geriatria.braden.domain.BradenCriterioEnum;
import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;
import com.inger.geriatria.braden.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BradenCalculatorTest {

    private BradenCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new BradenCalculator();
    }

    @Test
    @DisplayName("Puntuación mínima (todos 1) -> 6 puntos y ALTO RIESGO")
    void testPuntuacionMinimaAltoRiesgo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (BradenCriterioEnum criterio : BradenCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(criterio.name(), 1));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, 80, null);

        assertNotNull(preview);
        assertEquals(6, preview.resultado().puntuacionTotal());
        assertEquals("ALTO_RIESGO", preview.resultado().nivelRiesgo());
        assertTrue(preview.interpretacion().contains("Alto riesgo"));
        assertEquals("CON_RIESGO", preview.resultado().riesgoPorCriterio().get(BradenCriterioEnum.PERCEPCION_SENSORIAL.name()));
    }

    @Test
    @DisplayName("Puntuación 12 puntos -> ALTO RIESGO (punto de corte <= 12)")
    void testPuntuacionDoceAltoRiesgo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // 6 criterios con 2 puntos cada uno = 12 puntos
        for (BradenCriterioEnum criterio : BradenCriterioEnum.values()) {
            respuestas.add(new RespuestaItemDTO(criterio.name(), 2));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, 70, null);

        assertEquals(12, preview.resultado().puntuacionTotal());
        assertEquals("ALTO_RIESGO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación 13-14 puntos -> RIESGO MEDIO")
    void testPuntuacionTreceYCatorceRiesgoMedio() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.EXPOSICION_HUMEDAD.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.ACTIVIDAD.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.MOVILIDAD.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.NUTRICION.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 2)
        ); // Suma = 3 + 2*5 = 13

        PreviewResponseDTO preview = calculator.calcular(respuestas, 72, null);

        assertEquals(13, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_MEDIO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación 16 puntos -> RIESGO BAJO para paciente menor de 75 años")
    void testPuntuacionDieciseisRiesgoBajoMenor75() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.EXPOSICION_HUMEDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.ACTIVIDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.MOVILIDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.NUTRICION.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 2)
        ); // Suma = 3*4 + 2*2 = 16

        PreviewResponseDTO preview = calculator.calcular(respuestas, 70, null);

        assertEquals(16, preview.resultado().puntuacionTotal());
        assertEquals("RIESGO_BAJO", preview.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación 17 puntos -> SIN RIESGO para menor de 75 años, pero RIESGO BAJO para >= 75 años (rango 15-18)")
    void testDiferenciacionPorEdad() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.EXPOSICION_HUMEDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.ACTIVIDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.MOVILIDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.NUTRICION.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 2)
        ); // Suma = 3*5 + 2 = 17

        // Menor de 75 años: 17 puntos es SIN_RIESGO
        PreviewResponseDTO previewJoven = calculator.calcular(respuestas, 68, null);
        assertEquals(17, previewJoven.resultado().puntuacionTotal());
        assertEquals("SIN_RIESGO", previewJoven.resultado().nivelRiesgo());

        // Mayor o igual a 75 años: 17 puntos cae en 15-18 -> RIESGO_BAJO
        PreviewResponseDTO previewAdultoMayor = calculator.calcular(respuestas, 82, null);
        assertEquals(17, previewAdultoMayor.resultado().puntuacionTotal());
        assertEquals("RIESGO_BAJO", previewAdultoMayor.resultado().nivelRiesgo());
    }

    @Test
    @DisplayName("Puntuación máxima 23 puntos (5 criterios con 4 pts y roce con 3 pts) -> SIN RIESGO")
    void testPuntuacionMaximaSinRiesgo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (BradenCriterioEnum criterio : BradenCriterioEnum.values()) {
            int valor = (criterio == BradenCriterioEnum.ROCE_PELIGRO_LESIONES) ? 3 : 4;
            respuestas.add(new RespuestaItemDTO(criterio.name(), valor));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, 85, null);

        assertEquals(23, preview.resultado().puntuacionTotal());
        assertEquals("SIN_RIESGO", preview.resultado().nivelRiesgo());
        assertEquals("SIN_RIESGO", preview.resultado().riesgoPorCriterio().get(BradenCriterioEnum.MOVILIDAD.name()));
        assertEquals("SIN_RIESGO", preview.resultado().riesgoPorCriterio().get(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name()));
    }
}

