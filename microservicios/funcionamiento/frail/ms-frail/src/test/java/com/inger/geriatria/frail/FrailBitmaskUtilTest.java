package com.inger.geriatria.frail;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.frail.domain.FrailBitmaskUtil;
import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class FrailBitmaskUtilTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("Codificación y decodificación exacta mediante máscara de bits")
    void testBitmaskRoundtrip() {
        List<RespuestaItemDTO> original = List.of(
                new RespuestaItemDTO("FATIGA", 4, "Cansancio vespertino frecuente"),
                new RespuestaItemDTO("RESISTENCIA", 1, "Le cuesta mucho subir escalera"),
                new RespuestaItemDTO("AEROBICA", 1, null),
                new RespuestaItemDTO("ENFERMEDADES", 7, "Hipertensión, Diabetes, Cardiopatía, Artritis, ERC, Asma, ACV"),
                new RespuestaItemDTO("PERDIDA_PESO", 1, "Pérdida de 5.5 kg (8.2%)")
        );

        long bitmask = FrailBitmaskUtil.toBitmask(original);
        assertTrue(bitmask > 0);

        String notasJson = FrailBitmaskUtil.serializarNotasJson(original, objectMapper);
        assertNotNull(notasJson);

        Map<String, String> notasRecuperadas = FrailBitmaskUtil.parsearNotasJson(notasJson, objectMapper);
        List<RespuestaItemDTO> reconstruidas = FrailBitmaskUtil.fromBitmask(bitmask, notasRecuperadas);

        assertEquals(5, reconstruidas.size());

        assertEquals("FATIGA", reconstruidas.get(0).seccion());
        assertEquals(4, reconstruidas.get(0).valor());
        assertEquals("Cansancio vespertino frecuente", reconstruidas.get(0).nota());

        assertEquals("RESISTENCIA", reconstruidas.get(1).seccion());
        assertEquals(1, reconstruidas.get(1).valor());
        assertEquals("Le cuesta mucho subir escalera", reconstruidas.get(1).nota());

        assertEquals("AEROBICA", reconstruidas.get(2).seccion());
        assertEquals(1, reconstruidas.get(2).valor());
        assertNull(reconstruidas.get(2).nota());

        assertEquals("ENFERMEDADES", reconstruidas.get(3).seccion());
        assertEquals(7, reconstruidas.get(3).valor());
        assertEquals("Hipertensión, Diabetes, Cardiopatía, Artritis, ERC, Asma, ACV", reconstruidas.get(3).nota());

        assertEquals("PERDIDA_PESO", reconstruidas.get(4).seccion());
        assertEquals(1, reconstruidas.get(4).valor());
        assertEquals("Pérdida de 5.5 kg (8.2%)", reconstruidas.get(4).nota());
    }
}

