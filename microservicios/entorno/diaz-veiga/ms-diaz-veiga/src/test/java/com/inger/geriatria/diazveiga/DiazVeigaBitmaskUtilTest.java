package com.inger.geriatria.diazveiga;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.diazveiga.domain.DiazVeigaBitmaskUtil;
import com.inger.geriatria.diazveiga.domain.DiazVeigaItemEnum;
import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class DiazVeigaBitmaskUtilTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("Empaqueta y desempaca los 16 reactivos en 48 bits sin desbordar signo")
    void testBitmaskRoundTrip() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (DiazVeigaItemEnum item : DiazVeigaItemEnum.values()) {
            int val = Math.min(3, item.getValorMaximo());
            respuestas.add(new RespuestaItemDTO(item.getCodigo(), val, "Nota " + item.getCodigo()));
        }

        long bitmask = DiazVeigaBitmaskUtil.toBitmask(respuestas);
        assertTrue(bitmask > 0L, "La máscara debe mantenerse positiva en signed BIGINT");

        String notasJson = DiazVeigaBitmaskUtil.serializarNotasJson(respuestas, objectMapper);
        Map<String, String> notasParsed = DiazVeigaBitmaskUtil.parsearNotasJson(notasJson, objectMapper);

        List<RespuestaItemDTO> decoded = DiazVeigaBitmaskUtil.fromBitmask(bitmask, notasParsed);
        assertEquals(16, decoded.size());

        for (int i = 0; i < DiazVeigaItemEnum.values().length; i++) {
            DiazVeigaItemEnum expectedItem = DiazVeigaItemEnum.values()[i];
            int expectedVal = Math.min(3, expectedItem.getValorMaximo());
            assertEquals(expectedItem.name(), decoded.get(i).seccion());
            assertEquals(expectedVal, decoded.get(i).valor());
            assertEquals("Nota " + expectedItem.getCodigo(), decoded.get(i).nota());
        }
    }
}

