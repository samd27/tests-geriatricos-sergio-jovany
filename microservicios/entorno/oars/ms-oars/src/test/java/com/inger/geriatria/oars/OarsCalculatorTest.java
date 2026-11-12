package com.inger.geriatria.oars;

import com.inger.geriatria.oars.domain.OarsBitmaskUtil;
import com.inger.geriatria.oars.domain.OarsCalculator;
import com.inger.geriatria.oars.domain.OarsItemEnum;
import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;
import com.inger.geriatria.oars.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class OarsCalculatorTest {

    private OarsCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new OarsCalculator();
    }

    @Test
    @DisplayName("Grado 1: Excelentes recursos sociales cuando P13=3, P6=3, P7=4, P9=1, P4=4, P12=3")
    void testGrado1ExcelentesRecursos() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        respuestas.add(new RespuestaItemDTO("P1", 1, null)); // Casado
        respuestas.add(new RespuestaItemDTO("P2", 1, null)); // Vive esposo
        respuestas.add(new RespuestaItemDTO("P3", 1, null)); // Esposo
        respuestas.add(new RespuestaItemDTO("P4", 4, null)); // Vive con 4
        respuestas.add(new RespuestaItemDTO("P5", 6, null)); // 1-3 veces/sem
        respuestas.add(new RespuestaItemDTO("P6", 3, null)); // 5 o más
        respuestas.add(new RespuestaItemDTO("P7", 4, null)); // 1 vez al día
        respuestas.add(new RespuestaItemDTO("P8", 2, null)); // 2-6 veces
        respuestas.add(new RespuestaItemDTO("P9", 1, "Hija mayor")); // Confiar
        respuestas.add(new RespuestaItemDTO("P10", 0, null)); // Casi nunca soledad
        respuestas.add(new RespuestaItemDTO("P11", 1, null)); // Tan a menudo como quisiera
        respuestas.add(new RespuestaItemDTO("P12", 3, "Esposa e hija")); // Cuidado indefinido
        respuestas.add(new RespuestaItemDTO("P13", 3, null)); // Muy satisfactoria

        PreviewResponseDTO preview = calculator.calcular(respuestas, 74, "Paciente lúcido y con excelente red familiar");

        assertEquals(1, preview.resultado().puntuacionTotal());
        assertEquals("EXCELENTES_RECURSOS", preview.resultado().nivelRecursos());
        assertTrue(preview.interpretacion().contains("Excelentes recursos sociales"));
    }

    @Test
    @DisplayName("Grado 6: Recursos sociales totalmente deteriorados cuando P13=0, P6=0, P7=0, P9=0, P4=0, P12=0")
    void testGrado6TotalmenteDeteriorados() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        respuestas.add(new RespuestaItemDTO("P1", 2, null)); // Viudo
        respuestas.add(new RespuestaItemDTO("P2", 0, null)); // No
        respuestas.add(new RespuestaItemDTO("P3", 0, null)); // Nadie
        respuestas.add(new RespuestaItemDTO("P4", 0, null)); // Vive solo
        respuestas.add(new RespuestaItemDTO("P5", 0, null)); // Nunca
        respuestas.add(new RespuestaItemDTO("P6", 0, null)); // Ninguna
        respuestas.add(new RespuestaItemDTO("P7", 0, null)); // Ninguna vez
        respuestas.add(new RespuestaItemDTO("P8", 0, null)); // Ninguna vez
        respuestas.add(new RespuestaItemDTO("P9", 0, null)); // No confía en nadie
        respuestas.add(new RespuestaItemDTO("P10", 2, null)); // A menudo soledad
        respuestas.add(new RespuestaItemDTO("P11", 0, null)); // Algo triste
        respuestas.add(new RespuestaItemDTO("P12", 0, null)); // Sin ayuda
        respuestas.add(new RespuestaItemDTO("P13", 0, null)); // Muy insatisfactoria

        PreviewResponseDTO preview = calculator.calcular(respuestas, 82, "Aislamiento social severo");

        assertEquals(6, preview.resultado().puntuacionTotal());
        assertEquals("TOTALMENTE_DETERIORADOS", preview.resultado().nivelRecursos());
        assertTrue(preview.interpretacion().contains("totalmente deteriorados"));
    }

    @Test
    @DisplayName("Bitmask compacta y serialización de 13 ítems")
    void testBitmaskPackAndUnpack() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (OarsItemEnum item : OarsItemEnum.values()) {
            respuestas.add(new RespuestaItemDTO(item.name(), 1, "Nota " + item.getCodigo()));
        }

        long mask = OarsBitmaskUtil.toBitmask(respuestas);
        assertTrue(mask > 0L);

        List<RespuestaItemDTO> unpacked = OarsBitmaskUtil.fromBitmask(mask, null);
        assertEquals(13, unpacked.size());
        for (RespuestaItemDTO item : unpacked) {
            assertEquals(1, item.valor());
        }
    }
}

