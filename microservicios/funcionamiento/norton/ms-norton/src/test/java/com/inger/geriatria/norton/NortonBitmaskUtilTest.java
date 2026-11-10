package com.inger.geriatria.norton;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.norton.domain.NortonBitmaskUtil;
import com.inger.geriatria.norton.domain.NortonCriterioEnum;
import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class NortonBitmaskUtilTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("Conversión bidireccional entre lista de respuestas y bitmask")
    void testToBitmaskYFromBitmask() {
        List<RespuestaItemDTO> original = List.of(
                new RespuestaItemDTO("ESTADO_FISICO", 4, null),
                new RespuestaItemDTO("ESTADO_MENTAL", 3, null),
                new RespuestaItemDTO("ACTIVIDAD", 2, null),
                new RespuestaItemDTO("MOVILIDAD", 1, null),
                new RespuestaItemDTO("INCONTINENCIA", 3, null)
        );

        long bitmask = NortonBitmaskUtil.toBitmask(original);
        assertTrue(bitmask > 0, "El bitmask debe ser positivo");

        List<RespuestaItemDTO> reconstruido = NortonBitmaskUtil.fromBitmask(bitmask, null);
        assertEquals(5, reconstruido.size());

        assertEquals(4, reconstruido.get(0).valor());
        assertEquals(3, reconstruido.get(1).valor());
        assertEquals(2, reconstruido.get(2).valor());
        assertEquals(1, reconstruido.get(3).valor());
        assertEquals(3, reconstruido.get(4).valor());
    }

    @Test
    @DisplayName("Serialización y recuperación de notas de texto en formato JSON")
    void testSerializarYParsearNotasJson() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO("ESTADO_FISICO", 3, "Pérdida ponderal no intencional"),
                new RespuestaItemDTO("INCONTINENCIA", 2, "Sonda Foley permanente")
        );

        String json = NortonBitmaskUtil.serializarNotasJson(respuestas, objectMapper);
        assertNotNull(json);
        assertTrue(json.contains("ESTADO_FISICO"));
        assertTrue(json.contains("INCONTINENCIA"));

        Map<String, String> mapaNotas = NortonBitmaskUtil.parsearNotasJson(json, objectMapper);
        assertEquals("Pérdida ponderal no intencional", mapaNotas.get("ESTADO_FISICO"));
        assertEquals("Sonda Foley permanente", mapaNotas.get("INCONTINENCIA"));
    }
}

