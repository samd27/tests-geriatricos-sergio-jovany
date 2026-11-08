package com.inger.geriatria.cesd7.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Pruebas Unitarias para Cesd7BitmaskUtil")
class Cesd7BitmaskUtilTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    @DisplayName("Debe empacar y desempacar correctamente las 7 respuestas en 14 bits")
    void testToBitmaskAndFromBitmask() {
        // Valores de prueba: [0, 1, 2, 3, 0, 1, 2]
        List<RespuestaItemDTO> original = List.of(
                new RespuestaItemDTO("ITEM_1", 0, "Nota 1"),
                new RespuestaItemDTO("ITEM_2", 1, null),
                new RespuestaItemDTO("ITEM_3", 2, "Nota 3"),
                new RespuestaItemDTO("ITEM_4", 3, null),
                new RespuestaItemDTO("ITEM_5", 0, null),
                new RespuestaItemDTO("ITEM_6", 1, "Nota 6"),
                new RespuestaItemDTO("ITEM_7", 2, null)
        );

        long bitmask = Cesd7BitmaskUtil.toBitmask(original);

        // Verificamos que quepa dentro de 14 bits (valor maximo 2^14 - 1 = 16383)
        assertTrue(bitmask >= 0 && bitmask <= 16383, "El bitmask debe caber en 14 bits");

        Map<String, String> notasMap = Cesd7BitmaskUtil.extraerNotasMap(original);
        List<RespuestaItemDTO> unpacked = Cesd7BitmaskUtil.fromBitmask(bitmask, notasMap);

        assertEquals(7, unpacked.size());
        assertEquals(0, unpacked.get(0).valor());
        assertEquals("Nota 1", unpacked.get(0).nota());

        assertEquals(1, unpacked.get(1).valor());
        assertNull(unpacked.get(1).nota());

        assertEquals(2, unpacked.get(2).valor());
        assertEquals("Nota 3", unpacked.get(2).nota());

        assertEquals(3, unpacked.get(3).valor());
        assertEquals(0, unpacked.get(4).valor());
        assertEquals(1, unpacked.get(5).valor());
        assertEquals("Nota 6", unpacked.get(5).nota());
        assertEquals(2, unpacked.get(6).valor());
    }

    @Test
    @DisplayName("Debe manejar bitmask con todos los valores en 3 (valor maximo)")
    void testMaximoBitmask() {
        List<RespuestaItemDTO> maximos = new ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            maximos.add(new RespuestaItemDTO("ITEM_" + i, 3, null));
        }

        long bitmask = Cesd7BitmaskUtil.toBitmask(maximos);
        assertEquals(16383L, bitmask, "Todos los 14 bits deben ser 1: 0x3FFF = 16383");

        List<RespuestaItemDTO> unpacked = Cesd7BitmaskUtil.fromBitmask(bitmask, Map.of());
        for (RespuestaItemDTO item : unpacked) {
            assertEquals(3, item.valor());
        }
    }

    @Test
    @DisplayName("Debe serializar y deserializar notas JSON adecuadamente")
    void testNotasJson() {
        Map<String, String> notas = Map.of("ITEM_1", "Problema para dormir", "ITEM_6", "Afecto positivo bajo");
        String json = Cesd7BitmaskUtil.serializarNotasJson(notas, mapper);
        assertNotNull(json);

        Map<String, String> deserializadas = Cesd7BitmaskUtil.parsearNotasJson(json, mapper);
        assertEquals(2, deserializadas.size());
        assertEquals("Problema para dormir", deserializadas.get("ITEM_1"));
        assertEquals("Afecto positivo bajo", deserializadas.get("ITEM_6"));
    }
}

