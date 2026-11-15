package com.inger.geriatria.diazveiga;

import com.inger.geriatria.diazveiga.domain.DiazVeigaCalculator;
import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import com.inger.geriatria.diazveiga.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DiazVeigaCalculatorTest {

    private DiazVeigaCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new DiazVeigaCalculator();
    }

    @Test
    @DisplayName("Calcula 4 redes sociales activas cuando cónyuge, hijos, familiares y amigos están presentes")
    void testCuatroRedesActivas() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("P1", 1, null),  // Casado/a
                new RespuestaItemDTO("P2", 1, null),  // Tiene hijos
                new RespuestaItemDTO("P3", 1, null),  // Tiene parientes
                new RespuestaItemDTO("P4", 1, null),  // Tiene amigos
                new RespuestaItemDTO("P5", 3, null),
                new RespuestaItemDTO("P6", 1, null),
                new RespuestaItemDTO("P7", 3, null),
                new RespuestaItemDTO("P8", 3, null),
                new RespuestaItemDTO("P9", 2, null),
                new RespuestaItemDTO("P10", 3, null),
                new RespuestaItemDTO("P11", 2, null),
                new RespuestaItemDTO("P12", 1, null),
                new RespuestaItemDTO("P13", 2, null),
                new RespuestaItemDTO("P14", 2, null),
                new RespuestaItemDTO("P15", 1, null),
                new RespuestaItemDTO("P16", 3, null)
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 78, "Red familiar y social activa");

        assertEquals(4, preview.resultado().puntuacionTotal());
        assertEquals("CUATRO_REDES_ACTIVAS", preview.resultado().nivelRecursos());
        assertTrue(preview.interpretacion().contains("4 redes sociales activas"));
        assertTrue(preview.descripcion().contains("Cónyuge"));
        assertTrue(preview.descripcion().contains("Hijos"));
        assertTrue(preview.descripcion().contains("Familiares próximos"));
        assertTrue(preview.descripcion().contains("Amigos"));
        assertTrue(preview.descripcion().contains("Anexo 24"));
    }

    @Test
    @DisplayName("Calcula 0 redes sociales activas de manera estrictamente descriptiva")
    void testSinRedesActivas() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("P1", 3, null), // Viudo/a
                new RespuestaItemDTO("P2", 2, null), // No hijos
                new RespuestaItemDTO("P3", 2, null), // No parientes
                new RespuestaItemDTO("P4", 2, null)  // No amigos
        );

        PreviewResponseDTO preview = calculator.calcular(respuestas, 84, null);

        assertEquals(0, preview.resultado().puntuacionTotal());
        assertEquals("SIN_REDES_ACTIVAS", preview.resultado().nivelRecursos());
        assertTrue(preview.interpretacion().contains("Sin redes sociales activas"));
        assertEquals("No aplica", preview.resultado().clasificacionPorItem().get("CONYUGE_FRECUENCIA"));
    }
}

