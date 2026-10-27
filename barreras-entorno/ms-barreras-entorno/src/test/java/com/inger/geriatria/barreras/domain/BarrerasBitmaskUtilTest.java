package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BarrerasBitmaskUtilTest {

    @Test
    @DisplayName("Codifica y decodifica correctamente respuestas a máscara de 64 bits")
    void testBitmaskRoundtrip() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        respuestas.add(new RespuestaItemDTO("DOM_ESPACIO_SUFICIENTE", 1, null)); // bit 0
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_ADAPTADA", 0, null));   // bit 1
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_IDONEA", 1, null));    // bit 2
        respuestas.add(new RespuestaItemDTO("AUX_ACUDIDO_OTRO_LUGAR", 1, null)); // bit 46

        long mask = BarrerasBitmaskUtil.toBitmask(respuestas);

        // Bit 0 debe ser 1 (1L << 0 = 1)
        assertTrue((mask & (1L << SeccionEnum.DOM_ESPACIO_SUFICIENTE.ordinal())) != 0L);
        // Bit 1 debe ser 0
        assertEquals(0L, mask & (1L << SeccionEnum.DOM_VIVIENDA_ADAPTADA.ordinal()));
        // Bit 2 debe ser 1
        assertTrue((mask & (1L << SeccionEnum.DOM_VIVIENDA_IDONEA.ordinal())) != 0L);
        // Bit 46 debe ser 1
        assertTrue((mask & (1L << SeccionEnum.AUX_ACUDIDO_OTRO_LUGAR.ordinal())) != 0L);

        // Decodificación
        List<RespuestaItemDTO> reconstruidas = BarrerasBitmaskUtil.fromBitmask(mask);
        assertEquals(SeccionEnum.values().length, reconstruidas.size());

        RespuestaItemDTO domEspacio = reconstruidas.stream()
                .filter(r -> r.seccion().equals("DOM_ESPACIO_SUFICIENTE"))
                .findFirst().orElseThrow();
        assertEquals(1, domEspacio.valor());

        RespuestaItemDTO domAdaptada = reconstruidas.stream()
                .filter(r -> r.seccion().equals("DOM_VIVIENDA_ADAPTADA"))
                .findFirst().orElseThrow();
        assertEquals(0, domAdaptada.valor());

        RespuestaItemDTO auxOtro = reconstruidas.stream()
                .filter(r -> r.seccion().equals("AUX_ACUDIDO_OTRO_LUGAR"))
                .findFirst().orElseThrow();
        assertEquals(1, auxOtro.valor());
    }

    @Test
    @DisplayName("Maneja listas vacias o nulas de forma segura sin excepciones")
    void testBitmaskVacio() {
        assertEquals(0L, BarrerasBitmaskUtil.toBitmask(null));
        assertEquals(0L, BarrerasBitmaskUtil.toBitmask(List.of()));

        List<RespuestaItemDTO> lista = BarrerasBitmaskUtil.fromBitmask(0L);
        assertEquals(SeccionEnum.values().length, lista.size());
        assertTrue(lista.stream().allMatch(r -> r.valor() == 0));
    }
}
