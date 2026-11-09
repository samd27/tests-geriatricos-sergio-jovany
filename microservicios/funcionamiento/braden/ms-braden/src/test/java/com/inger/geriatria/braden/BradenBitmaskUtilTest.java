package com.inger.geriatria.braden;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.braden.domain.BradenBitmaskUtil;
import com.inger.geriatria.braden.domain.BradenCriterioEnum;
import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class BradenBitmaskUtilTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("Serialización y deserialización bidireccional de la máscara de bits")
    void testBitmaskRoundtrip() {
        List<RespuestaItemDTO> original = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 1),
                new RespuestaItemDTO(BradenCriterioEnum.EXPOSICION_HUMEDAD.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.ACTIVIDAD.name(), 3),
                new RespuestaItemDTO(BradenCriterioEnum.MOVILIDAD.name(), 4),
                new RespuestaItemDTO(BradenCriterioEnum.NUTRICION.name(), 2),
                new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 3)
        );

        long bitmask = BradenBitmaskUtil.toBitmask(original);
        assertTrue(bitmask > 0);

        List<RespuestaItemDTO> decodificada = BradenBitmaskUtil.fromBitmask(bitmask, null);

        assertEquals(6, decodificada.size());
        assertEquals(1, decodificada.get(0).valor());
        assertEquals(2, decodificada.get(1).valor());
        assertEquals(3, decodificada.get(2).valor());
        assertEquals(4, decodificada.get(3).valor());
        assertEquals(2, decodificada.get(4).valor());
        assertEquals(3, decodificada.get(5).valor());
    }

    @Test
    @DisplayName("Serialización de notas clínicas en formato JSON")
    void testSerializacionNotasJson() {
        List<RespuestaItemDTO> respuestas = List.of(
                new RespuestaItemDTO(BradenCriterioEnum.PERCEPCION_SENSORIAL.name(), 2, "Reacciona únicamente a estímulos dolorosos"),
                new RespuestaItemDTO(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name(), 1, "Deslizamiento frecuente en silla de ruedas")
        );

        String json = BradenBitmaskUtil.serializarNotasJson(respuestas, objectMapper);
        assertNotNull(json);
        assertTrue(json.contains("PERCEPCION_SENSORIAL"));
        assertTrue(json.contains("ROCE_PELIGRO_LESIONES"));

        Map<String, String> parseadas = BradenBitmaskUtil.parsearNotasJson(json, objectMapper);
        assertEquals("Reacciona únicamente a estímulos dolorosos", parseadas.get(BradenCriterioEnum.PERCEPCION_SENSORIAL.name()));
        assertEquals("Deslizamiento frecuente en silla de ruedas", parseadas.get(BradenCriterioEnum.ROCE_PELIGRO_LESIONES.name()));
    }
}

